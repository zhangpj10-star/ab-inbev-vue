/**
 * 客服渠道的纯映射函数（规划书 §4.4.21、§5.2）。
 *
 * 两个接口（`getCustomerServiceList` 客服页、`getHomePageCustomerService`
 * 首页弹窗）字段形状一致，两个页面又都要「缺名或缺链接的行直接扔掉」，
 * 映射收在这里一处；`api/product.js` 引了 axios，`node --test` 进不来，
 * 所以不放那边。
 *
 * 这里 import `./imageUrl`：它没有依赖，可以进测试；图标地址的解析
 * （对象 key → 带基址 URL）已在那边处理过一轮，不要再写第二份
 * ——客服页历史上就是因为复制了一份、只有一份修过而整页图标 404。
 */
import { resolveCustomerServiceIcon } from './imageUrl.js'

/**
 * 解析 `customerServiceLink`：后端两种形态都出现过——
 * 数组（取第一条非空）或已经挑好的字符串。
 *
 * @param {string[]|string|null|undefined} link
 * @returns {string} 可打开的 URL；没有则空串
 */
export const resolveCustomerServiceLink = (link) => {
  if (Array.isArray(link)) {
    const first = link.find((item) => item && String(item).trim())
    return first ? String(first).trim() : ''
  }
  return String(link ?? '').trim()
}

/**
 * 单条渠道 → 页面模型。
 *
 * @param {object} item 接口返回的单条客服渠道
 * @returns {{id: string, name: string, url: string, icon: string,
 *   sort: number, isAgent: boolean}}
 */
export const mapCustomerService = (item = {}) => ({
  id: String(item.customerServiceId ?? item.id ?? ''),
  name: item.customerServiceName ?? '',
  url: resolveCustomerServiceLink(item.customerServiceLink),
  icon: resolveCustomerServiceIcon(item.customerServiceIcon),
  sort: Number(item.sort || 0),
  // 「真人是客服」标记：有些站混合了机器人与人工入口，列表里给人工加徽标。
  isAgent: Number(item.isAgent) === 1,
})

/** 缺名字或链接的行不可用（点了也打不开），两个页面都要过滤。 */
export const isUsableCustomerService = (item) => Boolean(item && item.name && item.url)

/**
 * 客服页的排序（规划书 §4.4.21）：`isAgent` 降序（人工优先）+
 * `sort` 升序（后台配的顺序）。首页弹窗接口沿用 java01-vue 行为**不排序**，
 * 只取值（调用方自行决定要不要过这个函数）。
 *
 * @param {Array<object>} list 已映射的渠道
 * @returns {Array<object>} 新数组
 */
export const sortCustomerServiceList = (list = []) =>
  list
    .slice()
    .sort((a, b) => Number(b.isAgent) - Number(a.isAgent) || Number(a.sort) - Number(b.sort))

/**
 * 完整链路：映射 → 过滤 → （可选）排序。
 *
 * @param {Array<object>} list 接口原始数组
 * @param {{sort?: boolean}} [options] `sort: true` 时按人工优先 + sort 升序
 * @returns {Array<object>} 可渲染的渠道列表
 */
export const mapCustomerServiceList = (list = [], { sort = false } = {}) => {
  const mapped = (Array.isArray(list) ? list : []).filter(Boolean).map(mapCustomerService)
  const usable = mapped.filter(isUsableCustomerService)
  return sort ? sortCustomerServiceList(usable) : usable
}
