import { createRouter, createWebHistory } from 'vue-router'
import { useAppStore } from '@/stores/app'
import { decodeCompactTarget } from '@/utils/compactEntry'
import { buildEntryPath, isInternalTarget, isPromoTag, nextTag } from '@/utils/encryptedEntry'
import { decryptEntryUri } from '@/utils/entryCipher'
import { resolveSiteCode, withSiteCode } from '@/utils/sitePath'
import Layout from '@/layouts/Layout.vue'

import authRoutes from './modules/auth'
import diagnosticsRoutes from './modules/diagnostics'
import homeRoutes from './modules/home'
import marketRoutes from './modules/market'
import perksRoutes from './modules/perks'
import profileRoutes from './modules/profile'
import supportRoutes from './modules/support'
import walletRoutes from './modules/wallet'
import { prefixRoutes } from './prefixRoutes'

/**
 * 导航时玩家信息的新鲜度窗口（毫秒）。
 *
 * 30 秒是按「余额什么时候真的会变」定的：动钱的动作都在自己那一屏里显式
 * `force: true` 重新拉（提现、签到、领日薪、领礼包码），买产品则
 * `invalidatePlayerInfo()` 标记过期，都不依赖这个窗口。剩下能绕过的只有充值
 * 回调 —— 而那是从渠道页面回来，早就超过 30 秒了。
 *
 * 要改小先想清楚省的是什么：窗口越短，tab 之间来回切的那几次请求越省不掉。
 */
const PLAYER_INFO_MAX_AGE_MS = 30_000

/**
 * `/e/<payload>` 解密后第一次导航的一次性标记。
 *
 * 解密目标可能是 `/reg?c=...`：HEAD 的守卫会把它改写成 `/c/<code>/...`，
 * 但需求要求首次从 `/e/` 进入时保留原始目标，所以这一次跳过改写。标记只
 * 消费一次，后续导航仍按正常的 `/c/` 前缀逻辑走。
 */
let skipPromoRewriteOnce = false

/**
 * 当前是否处于 `/e/` 加密入口会话（模式 A + 地址栏遮罩）。
 *
 * - 进入 `/e/:payload` 时置 true（payload 无效也置 true）；
 * - true 时内部导航不做 `?c=` → `/c/` 的 HEAD 改写，afterEach 把地址栏
 *   replaceState 成新的 `/e/<短 token>`；
 * - 整页刷新会重新走 `/e/` 入口，模块状态自然重建；普通整页链接则回到 false。
 */
let encryptedMode = false

/**
 * `/e/<payload>` 加密推广入口：解密出完整站内 URI 后 replace 过去。
 *
 * 先试紧凑 token，再回落旧的长 token（随机 IV + 完整 URI + 32B HMAC）。
 * 解密失败/目标不是站内路径 → 回安全首页；未登录时后续守卫会照常送登录。
 *
 * @param {import('vue-router').RouteLocationNormalized} to 目标路由
 * @returns {string | { path: string }} 解密后的站内目标或安全首页
 */
const encryptedEntryRedirect = (to) => {
  encryptedMode = true
  const payload = to.params.payload ? String(to.params.payload) : ''
  const target = decodeCompactTarget(payload) || decryptEntryUri(payload)
  if (!isInternalTarget(target)) {
    // 无效 payload 也消费一次性 skip：即使 localStorage 有 invcode，也落到
    // 安全首页，而不是被守卫改写成 /c/<code>/...
    skipPromoRewriteOnce = true
    return { path: '/home' }
  }
  skipPromoRewriteOnce = true
  return target
}

const entryRoutes = [
  {
    path: '/e/:payload([A-Za-z0-9_-]+={0,2})',
    redirect: encryptedEntryRedirect,
  },
]

/**
 * 基础路由表（老地址）。
 *
 * 下面再克隆一份带 `/c/:code` 前缀的版本：邀请链接用 `/c/<邀请码>/reg` 这种
 * 路径，老地址 `/reg?c=`、`/home` 继续可用。克隆时 catch-all 也会变成
 * `/c/:code/:pathMatch(.*)*`，由克隆 helper 的 redirect 包装回到带前缀首页。
 */
const baseRoutes = [
  ...authRoutes,
  ...diagnosticsRoutes,
  { path: '/', redirect: '/home' },
  {
    // 布局壳：全部带底栏/会员头的页面都挂在这一层下（规划书 §4.2 的「布局」
    // 列）。/login 等顶层路由刻意不进来——登出即卸载 Layout，连带销毁
    // keep-alive 的全部缓存实例（§9-F1）。
    path: '/',
    component: Layout,
    children: [
      ...homeRoutes,
      ...marketRoutes,
      ...profileRoutes,
      ...perksRoutes,
      ...supportRoutes,
      ...walletRoutes,
    ],
  },
  {
    // 兜底：不做 404 页，本项目是 App 形态，用户不该看到路由错误；
    // 未登录时由守卫带 ?redirect= 送登录（§4.4.26）。
    path: '/:pathMatch(.*)*',
    redirect: '/home',
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) {
      return savedPosition
    } else {
      return { top: 0 }
    }
  },
  routes: [...entryRoutes, ...baseRoutes, ...prefixRoutes(baseRoutes)],
})

/** 去掉老式邀请码 query，保留其它参数（`?c=` 已被改写成路径里的 /c/<code>）。 */
const omitQueryCode = (query) => {
  const { c: _code, ...rest } = query
  return rest
}

router.beforeEach((to, from) => {
  // /e/ 入口自己 redirect，不参与这里的改写与遮罩。
  if (to.path.startsWith('/e/')) return true

  const toCode = to.params.code ? String(to.params.code) : ''
  // 从 /e/ 解密进来的第一次导航：保留原始目标，不把 ?c= 改写成 /c/...
  const skipPromoRewrite = skipPromoRewriteOnce
  skipPromoRewriteOnce = false

  if (encryptedMode) {
    // 加密入口会话：目标路由始终是明文路径（/c/CODE/...），地址栏在 afterEach
    // 遮罩成 /e/<短token>；因此这里不做 HEAD 的 ?c= 前缀改写。
    const fromCode = from.params.code ? String(from.params.code) : ''
    if (!skipPromoRewrite && !to.path.startsWith('/c/') && fromCode) {
      // 从 /c/CODE/... 切到无前缀页面时补回当前码与 t，避免推广码丢失。
      const rawFromT = Array.isArray(from.query.t) ? from.query.t[0] : from.query.t
      const t = isPromoTag(String(rawFromT ?? '')) ? String(rawFromT) : nextTag()
      const { c: _code, ...query } = to.query
      return { path: withSiteCode(fromCode, to.path), query: { ...query, t }, hash: to.hash }
    }
  } else if (!skipPromoRewrite) {
    const fromCode = from.params.code ? String(from.params.code) : ''
    // `?c=` 可能是重复参数（数组）：取第一个非空值。
    const rawQueryCode = Array.isArray(to.query.c)
      ? to.query.c.find((value) => value != null && String(value).trim() !== '')
      : to.query.c
    const storedCode = localStorage.getItem('invcode') || ''
    // 推广码优先级：目标路径的 /c/:code → 老式 ?c= → 当前路径的 /c/:code →
    // localStorage 已保存的 invcode。页面里 router.push('/home') 这类老地址
    // 不需要逐个改；老链接 ?c= 也在这里改写成新路径，避免首次进来后一直停在
    // 老地址、后续切页不带码。守卫只读 localStorage，不写。
    const { code: promoCode } = resolveSiteCode({
      pathCode: toCode,
      queryCode: rawQueryCode ? String(rawQueryCode) : '',
      currentCode: fromCode,
      storedCode,
    })
    if (!toCode && promoCode && !to.path.startsWith('/c/')) {
      // 改写后路径里已经带码，query 里残留的 c（包括空值）一并摘掉。
      const query = omitQueryCode(to.query)
      return { path: withSiteCode(promoCode, to.path), query, hash: to.hash }
    }
  }

  const token = localStorage.getItem('token')
  if (!token) {
    // /login、/reg、/forgot-password、/client-ip 用 meta.authFree 标记，
    // 克隆路由同样继承这个标记。
    if (to.meta.authFree === true) return true
    // 未登录访问受保护页：带 redirect 回登录，登录成功后回原页；带邀请码的
    // 路径回到同一个码的登录页。
    return {
      path: toCode ? withSiteCode(toCode, '/login') : '/login',
      query: to.fullPath === '/home' ? {} : { redirect: to.fullPath },
    }
  }
  if (to.meta.authFree === true) return true
  useAppStore().loadPlayerInfo({ maxAge: PLAYER_INFO_MAX_AGE_MS })
  return true
})

/**
 * 加密入口会话内把地址栏遮罩成 `/e/<短 token>`。
 *
 * 只 replace URL，不改 `history.state`；Vue Router 的 route.path/fullPath 仍是
 * 明文目标，页面参数、keep-alive、tab 高亮都不受影响。
 */
router.afterEach((to, from, failure) => {
  if (failure || !encryptedMode || to.path.startsWith('/e/')) return
  const masked = buildEntryPath(to.fullPath)
  if (!masked) return
  const href = router.resolve(masked).href
  window.history.replaceState(window.history.state, '', href)
})

export default router
