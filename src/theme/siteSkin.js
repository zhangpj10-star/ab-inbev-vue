import { DEFAULT_SKIN, SKIN_STORAGE_KEY, skins, resolveSkin } from './skins'
import { decrypt } from '@/utils/netaes'
import { resolveApiUrl } from './api'
import {
  readSiteConfig,
  siteConfigAge,
  writeSiteConfig,
  writeSiteConfigFetchedAt,
} from './siteConfig'
import { siteConfigStrategy } from './siteConfigRules'

/**
 * 启动时取回站点的运行时配置：皮肤、货币、区号、时区、logo。
 *
 * 它们都存在 site 行上，一份构建就能服务多个站点。取到的整份交给 siteConfig
 * 缓存，皮肤额外落一次 localStorage——它决定路由和主题，必须在模块求值前就位。
 *
 * This runs before the theme is applied, so it cannot use the axios wrapper —
 * that module pulls in the router, which resolves its pages from the skin. It
 * uses a plain fetch against the API base derived from the locally known skin;
 * the base URL does not depend on which skin the server ultimately reports.
 */

const REQUEST_TIMEOUT_MS = 2500

/**
 * 解析当前应使用的 API 基地址，移除尾斜杠以安全拼接接口路径。
 *
 * @returns {string} 开发环境返回代理前缀，生产环境按皮肤解析环境变量
 */
function apiBase() {
  const base = import.meta.env.DEV ? '/api' : resolveApiUrl()
  return base.replace(/\/+$/, '')
}

/**
 * 从响应体里读出站点配置。
 *
 * 密文解开之后是**整个信封** `{ code, msg, data: { skin, ... }, sign }`——
 * 配置在 `.data` 那一层，不在顶层。axios 拦截器平时会剥掉这层，但这里是启动时的
 * raw fetch，没有拦截器，得自己往里走一层。
 *
 * 两种形态都收：外层 data 已经是明文对象时直接读，是密文串时先解密再读。
 * 解开之后同样两层都试——只解密不往里走，拿到的还是 undefined，皮肤照样不生效。
 */
function readConfig(data) {
  if (!data) return null
  if (typeof data === 'object') return pickConfig(data)
  if (typeof data !== 'string') return null
  try {
    const plain = decrypt(data)
    return plain ? pickConfig(JSON.parse(plain)) : null
  } catch {
    return null
  }
}

/** 配置在信封的 data 里；顶层也试一次，省得换个返回形态又静默失效。 */
function pickConfig(envelope) {
  if (!envelope || typeof envelope !== 'object') return null
  const body = envelope.data ?? envelope
  return body && typeof body === 'object' ? body : null
}

/**
 * 启动时让站点配置就位。
 *
 * 缓存优先（stale-while-revalidate）：
 *
 * - 第一次访问没有缓存，必须等请求回来 —— 皮肤决定路由和主题，`resolveSkin()`
 *   在模块求值时就要读到它。
 * - 缓存还新鲜（见 `SITE_CONFIG_TTL_MS`）时**一个请求都不发**，首屏也不再等网络。
 * - 缓存过期时先用旧的把 App 启起来，后台顺手刷新，新值下次启动生效。
 *
 * 后台刷新里皮肤若变了，只落 localStorage，不会把当前这次会话切过去：
 * 会员正在用的页面当场换一套主题比晚半小时生效糟得多。
 *
 * @returns {Promise<string|null>} 这次同步落下的皮肤；用缓存或失败时返回 null
 */
export async function syncSiteConfig() {
  switch (siteConfigStrategy(readSiteConfig() != null, siteConfigAge())) {
    case 'cache':
      return null
    case 'revalidate':
      // 故意不 await：这一路的目的就是不让网络挡住首屏。
      void fetchSiteConfig()
      return null
    default:
      return fetchSiteConfig()
  }
}

/**
 * 取回站点配置并落地（整份 + 时间戳，皮肤另外落一次）。
 *
 * 每条失败路径都是静默且不阻塞的：网络差的时候 App 仍然要能起来，回落到本地
 * 已解析的皮肤。URL 上的 `?skin=` 优先，运营预览任何皮肤都不该被站点配置盖掉
 * —— `resolveSkin()` 自己也先读 URL，所以走缓存那条路时预览照样有效。
 *
 * @returns {Promise<string|null>} 这次落下的皮肤；未变更或失败时返回 null
 */
async function fetchSiteConfig() {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    const res = await fetch(`${apiBase()}/app/getSiteConfig`, {
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
    })
    if (!res.ok) return null
    const body = await res.json()
    // 响应体是加密的——GET 也一样，core-api 的 WriteOK 一律加密。
    // 直接读 body.data.skin 的话，data 是一串密文，取到的永远是 undefined。
    const config = readConfig(body?.data)
    if (!config) return null

    // 整份存下来。货币、区号、时区、logo 都在这里面。
    writeSiteConfig(config)
    // 时间戳和配置一起写。只写配置的话下次启动算不出新鲜度，等于 TTL 没生效。
    writeSiteConfigFetchedAt()

    // 皮肤单独处理：它决定路由和主题，必须在 createApp 之前落到 localStorage，
    // 供 resolveSkin() 在模块求值时读到。
    //
    // URL 上的 ?skin= 优先，运营预览任何皮肤都不该被站点配置盖掉。
    const fromUrl = new URLSearchParams(location.search).get('skin')
    if (fromUrl && skins[fromUrl]) return null

    const skin = typeof config.skin === 'string' ? config.skin : null
    if (!skin || !skins[skin] || skin === DEFAULT_SKIN) {
      // 'default' 是列默认值，含义是「没配」；本站不认识的 skin（旧站点行
      // 还写着 blueblack / nestle 之类）同样忽略，停留在本地已解析的皮肤。
      return null
    }
    if (skin === resolveSkin()) return skin
    localStorage.setItem(SKIN_STORAGE_KEY, skin)
    return skin
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}
