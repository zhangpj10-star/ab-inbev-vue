/**
 * 团队页推广链接的本地快照。
 *
 * 推广链接只该在两种情况下变化：邀请码换了，或者会员自己点了刷新按钮。
 * 页面重新打开、切 tab、重新加载都不应该换一条 —— 短链服务按 target 复用，
 * 前端每次重新生成 t 的话，每次打开都会新建一条短链，会员也会看到链接在变。
 *
 * 存在 localStorage 而不是内存：H5 经常是从头打开的，内存活不过一次重启。
 * 每个邀请码一个键：同一台设备换账号时，各人的链接互不覆盖，也不会把
 * 上一个人的链接显示给下一个人。
 */

/** localStorage 键前缀，完整键是 `app_promo_link:<邀请码>`。 */
export const PROMO_LINK_STORAGE_PREFIX = 'app_promo_link:'

/**
 * 某邀请码的 localStorage 键。
 *
 * @param {string} code 邀请码
 * @returns {string} 存储键
 */
function itemKey(code) {
  return `${PROMO_LINK_STORAGE_PREFIX}${code}`
}

/** t 的形态：恰好 2 位字母或数字（与 compactEntry.isPromoTag 一致）。 */
const TAG_PATTERN = /^[A-Za-z0-9]{2}$/

/** 短链只接受 http/https 绝对地址。 */
const SHORT_URL_PATTERN = /^https?:\/\//i

/**
 * 读取某邀请码上次保存的推广链接快照。
 *
 * 坏数据（JSON 解析失败、字段类型不对、t 非法）一律当作没有缓存：重新生成
 * 一条总比把 undefined 拼进链接好。
 *
 * @param {Storage|null} storage localStorage；不可用时传 null
 * @param {string} code 邀请码
 * @returns {{ t: string, url: string }|null} t 与短链地址；没有短链时 url 为空串
 */
export function readPromoLink(storage, code) {
  if (!storage || typeof code !== 'string' || code === '') return null
  try {
    const raw = storage.getItem(itemKey(code))
    if (!raw) return null
    const saved = JSON.parse(raw)
    if (!saved || saved.code !== code) return null
    if (typeof saved.t !== 'string' || !TAG_PATTERN.test(saved.t)) return null
    const url = typeof saved.url === 'string' && SHORT_URL_PATTERN.test(saved.url) ? saved.url : ''
    return { t: saved.t, url }
  } catch {
    return null
  }
}

/**
 * 保存某邀请码当前使用的推广链接快照。
 *
 * url 允许为空：站点没开短链或短链服务失败时，至少把 t 固定住，下次打开
 * 还是同一条长链。
 *
 * @param {Storage|null} storage localStorage；不可用时传 null
 * @param {string} code 邀请码
 * @param {string} t 2 位 t
 * @param {string} [url=''] 短链地址
 * @returns {void}
 */
export function writePromoLink(storage, code, t, url = '') {
  if (!storage || typeof code !== 'string' || code === '' || !TAG_PATTERN.test(t)) return
  const shortUrl = typeof url === 'string' && SHORT_URL_PATTERN.test(url) ? url : ''
  try {
    storage.setItem(itemKey(code), JSON.stringify({ code, t, url: shortUrl }))
  } catch {
    /* 无痕模式、配额满：退化成每次打开重新生成 */
  }
}

/**
 * 清掉某邀请码的推广链接快照。点刷新时先清，避免新短链还没回来就
 * 重新打开页面时又读到旧链接。
 *
 * @param {Storage|null} storage localStorage；不可用时传 null
 * @param {string} code 邀请码
 * @returns {void}
 */
export function clearPromoLink(storage, code) {
  if (!storage || typeof code !== 'string' || code === '') return
  try {
    storage.removeItem(itemKey(code))
  } catch {
    /* 无痕模式、配额满：没有可清的东西 */
  }
}
