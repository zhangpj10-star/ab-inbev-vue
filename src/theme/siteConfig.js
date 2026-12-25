import { resolveUploadUrl, setAssetBase } from '@/utils/imageUrl'
import * as rules from './siteConfigRules'

/**
 * 站点运行时配置的读写。
 *
 * 取舍规则在 ./siteConfigRules——那边没有任何依赖，可以直接跑测试。这里只管
 * localStorage：读、写，以及把「没传 config」解释成「读缓存那份」。
 */

export const SITE_CONFIG_STORAGE_KEY = 'app_site_config'

/**
 * 配置取回来的时刻。
 *
 * 单独一个键，不塞进配置对象里：存下来的那份应该就是后端返回的原样，混进一个
 * 前端造的字段之后，「站点配了什么」和「我们什么时候取的」就分不开了。
 */
export const SITE_CONFIG_FETCHED_AT_KEY = 'app_site_config_at'

/** 读缓存的站点配置；没有或坏了都返回 null。 */
export function readSiteConfig() {
  try {
    const raw = localStorage.getItem(SITE_CONFIG_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    return null
  }
}

/** 写缓存。localStorage 满了或被禁用时静默放弃——配置不该挡住启动。 */
export function writeSiteConfig(config) {
  try {
    localStorage.setItem(SITE_CONFIG_STORAGE_KEY, JSON.stringify(config))
  } catch {
    /* 无痕模式、配额满：下次启动再取一次就是了 */
  }
}

/** 记下配置是什么时候取回来的。写不进去就当没有缓存，顶多多发一次请求。 */
export function writeSiteConfigFetchedAt(at = Date.now()) {
  try {
    localStorage.setItem(SITE_CONFIG_FETCHED_AT_KEY, String(at))
  } catch {
    /* 无痕模式、配额满：下次启动照常重新取 */
  }
}

/**
 * 缓存取回来已经多久了（毫秒）。
 *
 * 没有时间戳、时间戳是坏值、或者它落在未来（会员把系统时间往前调过）都返回
 * Infinity —— 让调用方当成「过期」。算出一个负数交出去的话，`siteConfigStrategy`
 * 会把它当成刚取的，那台手机上配置就再也不刷新了。
 */
export function siteConfigAge(now = Date.now()) {
  try {
    const raw = localStorage.getItem(SITE_CONFIG_FETCHED_AT_KEY)
    if (!raw) return Infinity
    const at = Number(raw)
    if (!Number.isFinite(at) || at > now) return Infinity
    return now - at
  } catch {
    return Infinity
  }
}

/** 站点对皮肤租户配置的覆盖项。不传则用缓存那份。 */
export function siteTenantOverrides(config = readSiteConfig()) {
  return rules.siteTenantOverrides(config)
}

/** 当前站点的邀请码规则（位数、字符集、大小写）。不传则用缓存那份。 */
export function inviteCodeRule(config = readSiteConfig()) {
  return rules.inviteCodeRule(config)
}

/** 当前站点的银行卡号规则（允许的位数）。不传则用缓存那份。 */
export function bankAccountRule(config = readSiteConfig()) {
  return rules.bankAccountRule(config)
}

/** 当前站点的绑卡上限（每人最多几张）。不传则用缓存那份。 */
export function bankCardLimit(config = readSiteConfig()) {
  return rules.bankCardLimit(config)
}

/**
 * 当前站点的 App 下载地址（迁移 00072）。不传则用缓存那份。
 *
 * 空串 = 未配置：「我的」页据此不显示下载入口。地址是后台运营配的，只认字符串、
 * 只 trim、不校验——配错的后果是点了打不开，与客服链接同一取向。
 */
export function appDownloadUrl(config = readSiteConfig()) {
  return rules.appDownloadUrl(config)
}

/** 站点是否启用了推广短链。不传则用缓存那份。 */
export function shortLinkEnabled(config = readSiteConfig()) {
  return rules.shortLinkEnabled(config)
}

/** 站点配置的 logo 相对路径。不传则用缓存那份。 */
export function siteLogoPath(config = readSiteConfig()) {
  return rules.siteLogoPath(config)
}

/**
 * 当前站点的 logo 地址。
 *
 * 站点在控制台传了就用它，没传回落到皮肤自带的 logo（由调用方传进来，见
 * utils/siteLogo.js）。放在这里而不是 theme/index：组件不该为了一个 logo
 * 把整套主题应用逻辑拉进来。
 */
export function resolveSiteLogo(fallback = '') {
  const path = siteLogoPath()
  return path ? resolveUploadUrl(path) : fallback
}

/**
 * 把本站的资源基址推给 imageUrl。
 *
 * 在 createApp 之前调用：图片地址是在渲染时拼的，晚一步就会有一批图先按
 * 默认基址渲染出来，看起来像偶发的图裂。
 *
 * 取缓存那份而不是这次取数的结果：网络失败时还有上一次的值可用，
 * 而资源域名基本不变——比让整站图片退回 /uploads 强。
 */
export function applyAssetBase() {
  const config = readSiteConfig()
  setAssetBase(config?.assetBaseUrl)
}
