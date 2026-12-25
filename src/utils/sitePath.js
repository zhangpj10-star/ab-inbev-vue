/**
 * 邀请码路径前缀（`/c/<code>/...`）的纯函数。
 *
 * 邀请链接以前是 `/reg?c=2DARM4`，现在默认用 `/c/2DARM4/reg`：邀请码成为路径的
 * 一段，页面里的相对跳转也不会把码弄丢。这里只拼字符串、不碰路由实例，也不
 * import 任何模块 —— `node --test` 能直接跑。
 *
 * **邀请码大小写敏感**（后端按原样比对），所以这里一律原样保留，只做 URI 编码，
 * 任何地方都不要 toLowerCase/toUpperCase。
 */

/** 路径里承载邀请码的那一段：`/c/<code>/...` 里的 `c`。 */
export const SITE_CODE_SEGMENT = 'c'

/**
 * 给绝对路径加上 `/c/<code>` 前缀。
 *
 * @param {string} code 邀请码（与老链接的 `?c=` 同值）；空串表示不带码，原样返回 path
 * @param {string} [path='/'] 绝对路径；`/` 表示首页（不带结尾斜杠）
 * @returns {string} 带前缀的路径；code 为空时是原 path
 */
export function withSiteCode(code, path = '/') {
  if (!code) return path
  const prefix = `/${SITE_CODE_SEGMENT}/${encodeURIComponent(String(code))}`
  if (!path || path === '/') return prefix
  return `${prefix}${path.startsWith('/') ? path : `/${path}`}`
}

/**
 * 去掉 `/c/<code>` 前缀，用于 tab 激活态之类的路径比较。
 *
 * 段名 `c` 大小写不敏感（`/C/<code>/...` 也能还原，浏览器地址栏有时会被
 * 手动改成大写）；邀请码本身大小写不动，也不做任何大小写比较。
 *
 * @param {string} path 当前路径（通常来自 route.path）
 * @returns {string} 去掉前缀的路径；没有前缀时原样返回
 */
export function stripSiteCode(path) {
  const value = String(path ?? '')
  const prefix = `/${SITE_CODE_SEGMENT}/`
  // 只对段名做大小写归一，不碰邀请码。
  if (value.slice(0, prefix.length).toLowerCase() !== prefix) return value
  const rest = value.slice(prefix.length)
  const slash = rest.indexOf('/')
  // `/c/<code>`、`/C/<code>` 与带结尾斜杠的形式都表示首页。
  if (slash === -1) return '/'
  return rest.slice(slash) || '/'
}

/**
 * 计算本次导航应优先使用的推广码。
 *
 * 优先级：目标路径显式 code → 目标 query 的 c → 当前路径 code →
 * localStorage 已保存的 invcode。只有 query 来源需要调用方从 query 中删掉 c。
 *
 * @param {{ pathCode?: string, queryCode?: string, currentCode?: string, storedCode?: string }} sources 各来源的码
 * @returns {{ code: string, source: 'path'|'query'|'current'|'stored'|'none' }} 推广码与来源
 */
export function resolveSiteCode(sources = {}) {
  const pathCode = String(sources.pathCode ?? '').trim()
  if (pathCode) return { code: pathCode, source: 'path' }
  const queryCode = String(sources.queryCode ?? '').trim()
  if (queryCode) return { code: queryCode, source: 'query' }
  const currentCode = String(sources.currentCode ?? '').trim()
  if (currentCode) return { code: currentCode, source: 'current' }
  const storedCode = String(sources.storedCode ?? '').trim()
  if (storedCode) return { code: storedCode, source: 'stored' }
  return { code: '', source: 'none' }
}
