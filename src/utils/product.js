/**
 * 产品列表取值与映射。
 *
 * 这个模块刻意不 import 任何东西：规则要能被 `node --test` 直接跑，不必为一段
 * 纯判断引入整套前端测试工具链。同 utils/banner.js。
 */

/**
 * 仅展示（不可购买）的状态值，与后端 repository/catalog.go 的
 * productStatusDisplayOnly 对应。
 */
const PRODUCT_STATUS_DISPLAY_ONLY = 2

/**
 * 把 /app/getProductList 的一条产品映射成页面形状。
 *
 * 状态三态：0 启用（列表显示、可购买）、1 禁用（后端不下发、列表不显示）、
 * 2 仅展示（列表显示、不可购买）。字段缺失（老后端不带 productStatus）时按
 * 可购买兜底 —— H5 与后端是各自发布的，没有这个兜底会让所有产品在旧后端上
 * 都变成「不可用」。
 *
 * islock 是页面既有的置灰/点击拦截开关（'0' 可买，其余不可买），仅展示复用它，
 * 5 份皮肤副本不用改样式；unavailable 另给文案与 Toast 一个明确的判据。
 *
 * @param {object} [item] 后端返回的一条产品，兼容老命名字段。
 * @returns {object} 页面形状的产品对象。
 */
export const mapProduct = (item = {}) => {
  const unavailable =
    Number(item.productStatus ?? item.product_status ?? 0) === PRODUCT_STATUS_DISPLAY_ONLY
  return {
    id: String(item.productId ?? item.id ?? ''),
    name: item.productName ?? item.name ?? '',
    productImages: item.productImages ?? item.productImage ?? item.imgurl ?? '',
    day: String(item.earningCycle ?? item.day ?? ''),
    day_income: String(item.dailyEarnings ?? item.day_income ?? ''),
    total_income: String(item.totalEarnings ?? item.total_income ?? ''),
    price: String(item.productPrice ?? item.price ?? ''),
    islock: unavailable ? '1' : '0',
    unavailable,
    dailyPurchaseLimit: item.dailyPurchaseLimit ?? 0,
  }
}

/**
 * 产品预期合计收益（详情页 ROI 与里程碑的基数）。
 *
 * 优先用后端投影 `total_income`（= daily × cycle）；老回包缺这个字段时用
 * `day_income × day` 兜底，两个都读不到返回 0（页面据此不显示 ROI）。
 *
 * @param {{total_income?: string|number, day_income?: string|number, day?: string|number}} product 映射后的产品
 * @returns {number} 预期合计收益
 */
export const resolveTotalIncome = (product = {}) => {
  const total = Number(product.total_income)
  if (Number.isFinite(total) && total > 0) return total
  const daily = Number(product.day_income)
  const days = Number(product.day)
  if (Number.isFinite(daily) && daily > 0 && Number.isFinite(days) && days > 0) {
    return daily * days
  }
  return 0
}

/**
 * ROI 百分比（规划书 §4.5）：`total_income / price × 100`，保留 1 位小数。
 *
 * price 为 0（或缺失/非法）时返回 null —— 页面据此不渲染 ROI chip，
 * 而不是显示一个除零得来的 Infinity。
 *
 * @param {string|number} price 产品价格
 * @param {string|number} totalIncome 预期合计收益
 * @returns {number|null} 百分比数值（如 3000）；不可计算时为 null
 */
export const calcRoiPercent = (price, totalIncome) => {
  const p = Number(price)
  const total = Number(totalIncome)
  if (!Number.isFinite(p) || p <= 0) return null
  if (!Number.isFinite(total) || total <= 0) return null
  return Math.round((total / p) * 1000) / 10
}

/**
 * 产品图兜底房间图的轮换（规划书 §8.2：工位 / 会议室 / 办公室三张）。
 *
 * 卡片没有 `floor` 以外的稳定序号，用 `floor - 1` 取模轮换；同一屏里
 * 多张缺图的产品卡因此不会全部显示同一张兜底图（看起来像图片全挂）。
 * 入参非法时回退到第一张，保证「兜底图本身不能为空串」。
 *
 * @param {string[]} fallbacks 已解析好的兜底图地址（保持顺序）
 * @param {number} index 轮换序号（页面传 floor - 1）
 * @returns {string} 选中的兜底图地址；列表为空返回空串
 */
export const pickRoomFallback = (fallbacks, index = 0) => {
  if (!Array.isArray(fallbacks) || fallbacks.length === 0) return ''
  const n = Number(index)
  const i = Number.isFinite(n) ? Math.abs(Math.trunc(n)) : 0
  return fallbacks[i % fallbacks.length] || fallbacks[0]
}

/**
 * 详情页「What you'll have collected」里程碑（规划书 §4.4.6）。
 *
 * 三个观察点：7 天 / 15 天 / 全周期，金额 = 日收益 × 天数。天数按
 * `min(n, cycle)` 截断，避免周期只有 5 天时出现「7 天」的笑话；截断后
 * 重复的天数只保留一个（5 天周期不会排出三行一样的）。
 *
 * @param {{day?: string|number, day_income?: string|number}} product 映射后的产品
 * @returns {Array<{days: number, amount: number}>} 里程碑（天数升序）
 */
export const resolveMilestones = (product = {}) => {
  const cycle = Math.floor(Number(product.day) || 0)
  const daily = Number(product.day_income)
  if (cycle <= 0) return []
  const days = [...new Set([7, 15, cycle].map((n) => Math.min(n, cycle)))].sort((a, b) => a - b)
  return days.map((value) => ({
    days: value,
    amount: Number.isFinite(daily) && daily > 0 ? daily * value : 0,
  }))
}
