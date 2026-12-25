/**
 * 产品价格分档（规划书 §4.4.5）。
 *
 * 参考站按 L1–L8 楼层分组；我们的 getProductList 没有楼层字段 → 改按价格归档。
 * 分组标题用分档名（Essential / Standard / Pro / Signature），其中
 * **「Standard」是自造分组名**——参考站只有 Essential / Pro / Signature 三个
 * 楼层名，文案终稿见规划书第 11 章开放问题。
 *
 * 区间边界按「左开右闭」写死：`min < price <= max`。
 * 即：200 归 essential、1000 归 standard、5000 归 pro、5000 以上落 signature。
 * 分档 chips 与分组标题共用这一份常量（零依赖，node --test 直接跑）。
 */

export const PRODUCT_BANDS = [
  { key: 'essential', min: 0, max: 200 },
  { key: 'standard', min: 200, max: 1000 },
  { key: 'pro', min: 1000, max: 5000 },
  // 最后一档没有上界：用 Infinity，比较逻辑就能保持一条公式。
  { key: 'signature', min: 5000, max: Infinity },
]

/** 「全部」筛选的 key（不是分组，只是 chips 的第一个）。 */
export const BAND_ALL = 'all'

/**
 * 价格落在哪个分档。
 *
 * @param {string|number} price 产品价格
 * @returns {{key: string, min: number, max: number}|null} 命中的分档；价格非法返回 null
 */
export const bandOf = (price) => {
  const value = Number(price)
  if (!Number.isFinite(value) || value <= 0) return null
  return PRODUCT_BANDS.find((band) => value > band.min && value <= band.max) || null
}

/**
 * 价格是否命中某个筛选 key（`all` 恒命中）。
 *
 * @param {string|number} price 产品价格
 * @param {string} bandKey 分档 key 或 BAND_ALL
 * @returns {boolean} 是否显示
 */
export const matchesBand = (price, bandKey) => {
  if (bandKey === BAND_ALL) return true
  return bandOf(price)?.key === bandKey
}

/**
 * 按分档分组（保持分档顺序，空组不输出）。
 *
 * @param {Array<{price: string|number}>} products 产品列表
 * @returns {Array<{band: object, items: Array}>} 分组结果
 */
export const groupByBand = (products = []) =>
  PRODUCT_BANDS.map((band) => ({
    band,
    items: products.filter((item) => bandOf(item?.price)?.key === band.key),
  })).filter((group) => group.items.length > 0)
