/**
 * 路由表的邀请码前缀克隆。
 *
 * 每条现有路由都要有 `/c/:code/...` 版本，但逐一复制路由表既啰嗦、也一定会
 * 在新增页面时漏掉。这里把 base routes 深克隆一份、统一加前缀：
 *
 * - 顶层 `/` 变成 `/c/:code`，`/login` 变成 `/c/:code/login`；
 * - 相对子路由保持原 path（父路径已经带前缀），绝对子路由也加前缀；
 * - 克隆路由删掉 `name`：同名两条记录会让 `router.push({ name })` 解析到哪一条
 *   不确定，vue-router 也会报重复命名；
 * - 字符串 `redirect` 包成函数，用 `to.params.code` 生成带前缀的目标；
 *   已经是函数的 redirect 原样保留（它自己会收到带 code 的 `to`）。
 *
 * `meta` / `component` / `props` 等保持原引用，皮肤动态解析那一套不受影响。
 * 这个模块只依赖无 import 的 `sitePath`，`node --test` 能直接跑。
 */
import { SITE_CODE_SEGMENT, withSiteCode } from '../utils/sitePath.js'

/** 克隆路由默认挂载的前缀；`:code` 是 vue-router 的邀请码参数。 */
export const DEFAULT_SITE_PREFIX = `/${SITE_CODE_SEGMENT}/:code`

/**
 * 给一条路由的 path 加前缀。
 *
 * 相对子路径（不以 `/` 开头）保持不动：它已经挂在带前缀的父路径下面。
 *
 * @param {string} path 原路由 path
 * @param {string} prefix 前缀（默认 `/c/:code`）
 * @returns {string} 加前缀后的 path
 */
const prefixPath = (path, prefix) => {
  if (typeof path !== 'string' || !path.startsWith('/')) return path
  if (path === '/') return prefix
  return `${prefix}${path}`
}

/**
 * alias 与 path 同规则：绝对地址加前缀，相对地址保持不动。
 *
 * @param {string | string[]} alias 原 alias
 * @param {string} prefix 前缀
 * @returns {string | string[]} 加前缀后的 alias
 */
const prefixAlias = (alias, prefix) => {
  if (typeof alias === 'string') return prefixPath(alias, prefix)
  if (Array.isArray(alias)) return alias.map((item) => prefixAlias(item, prefix))
  return alias
}

/**
 * 把字符串 redirect 包成能带上邀请码的函数。
 *
 * 函数式 redirect 不二次包装：它自己会收到带 `code` 的 `to`，能自行决定目标
 * （java01-vue 的首页落点就是这种写法）。
 *
 * @param {string | Function | object} redirect 原 redirect
 * @returns {string | Function | object} 可安全放进克隆路由的 redirect
 */
const wrapRedirect = (redirect) => {
  if (typeof redirect !== 'string') return redirect
  return (to) => {
    const code = to?.params?.code ? String(to.params.code) : ''
    return code ? { path: withSiteCode(code, redirect) } : redirect
  }
}

/**
 * 深克隆单条路由（含 children），不修改原对象。
 *
 * @param {object} route 原路由记录
 * @param {string} prefix 前缀
 * @returns {object} 克隆后的路由记录
 */
const cloneRoute = (route, prefix) => {
  const cloned = { ...route }
  // 重名会让 vue-router 解析歧义；带前缀的记录只按 path 访问。
  delete cloned.name
  cloned.path = prefixPath(route.path, prefix)
  if (route.redirect !== undefined) cloned.redirect = wrapRedirect(route.redirect)
  if (route.alias !== undefined) cloned.alias = prefixAlias(route.alias, prefix)
  if (Array.isArray(route.children)) {
    cloned.children = route.children.map((child) => cloneRoute(child, prefix))
  }
  return cloned
}

/**
 * 克隆整张路由表并给每条路径加上邀请码前缀。
 *
 * @param {object[]} routes 原路由表（不会被修改）
 * @param {string} [prefix='/c/:code'] 前缀
 * @returns {object[]} 带前缀的路由表
 */
export function prefixRoutes(routes, prefix = DEFAULT_SITE_PREFIX) {
  if (!Array.isArray(routes)) return []
  return routes.map((route) => cloneRoute(route, prefix))
}
