/**
 * 资金流水（/fund-flow）的窗口聚合纯函数（规划书 §4.4.8、§4.5）。
 *
 * 后端返回的 `createTime` 已经是**站点本地墙上时间**串，这里有两条铁律：
 * - 只取串的日期部分当分组键（站点时区的日历日），**不做二次时区换算**（§9-C4）；
 * - 「今天/窗口起点」用 `Intl.DateTimeFormat(siteTz)` 取站点时区的现在，
 *   与日期串在同一「日历数值」坐标系里做天数加减（与 utils/time.js 同一套尺子）。
 *
 * 本模块供 `useFundFlow` 使用，零浏览器依赖，`node --test` 可直接跑。
 */
import { siteWallClock } from './time.js'

const DAY_MS = 86_400_000

/** 数字补零到两位。 */
const pad2 = (n) => String(n).padStart(2, '0')

/**
 * 墙上时间串的日期键（`YYYY-MM-DD`）。
 *
 * @param {string} value 后端下发的墙上时间串
 * @returns {string} 日期键；解析不了返回空串
 */
export const wallClockDateKey = (value) => {
  const match = String(value ?? '').match(/^(\d{4}-\d{2}-\d{2})/)
  return match ? match[1] : ''
}

/**
 * 站点时区「今天」的日期键。
 *
 * @param {string} timezone IANA 时区名（如 Asia/Manila）
 * @param {Date} [now] 参照时刻，默认当前时间（测试传固定值）
 * @returns {string} `YYYY-MM-DD`
 */
export const siteTodayKey = (timezone, now = new Date()) => {
  const p = siteWallClock(timezone, now)
  return `${p.year}-${pad2(p.month)}-${pad2(p.day)}`
}

/**
 * 日期键加减天数（纯日历运算，不碰时区）。
 *
 * @param {string} key `YYYY-MM-DD`
 * @param {number} days 正数往后、负数往前
 * @returns {string} `YYYY-MM-DD`
 */
export const shiftDateKey = (key, days) => {
  const [year, month, day] = String(key).split('-').map(Number)
  const shifted = new Date(Date.UTC(year, month - 1, day) + days * DAY_MS)
  return `${shifted.getUTCFullYear()}-${pad2(shifted.getUTCMonth() + 1)}-${pad2(shifted.getUTCDate())}`
}

/**
 * 日期键的短标签（趋势图坐标轴用）：`2 Oct` / `12 Sep`。
 *
 * 月份名用固定数组，不走 `Intl`：不同引擎/ICU 版本对 `en-GB` 的缩写不一致
 * （`Sept` vs `Sep`），坐标轴是装饰性文案，稳定比紧跟 ICU 重要。
 *
 * @param {string} key `YYYY-MM-DD`
 * @returns {string} 例：`2 Oct`
 */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export const formatDateKeyShort = (key) => {
  const [, month, day] = String(key).split('-').map(Number)
  const name = MONTHS[month - 1]
  return name ? `${day} ${name}` : ''
}

/**
 * 把流水记录按「站点时区的日历日」聚成趋势与汇总。
 *
 * - 窗口 = 含今天在内的最近 `days` 个站点日；「上一周期」= 紧邻窗口之前的
 *   同样长度天数（记录不够时按已有记录算，页面自行标注 Partial data）；
 * - 柱子高度做归一化：返回 `max`（正数合计的最大值，全 0 时为 1，页面按它
 *   换算百分比，别除以 0）。
 *
 * @param {Array<{changeAmount: number, changeTime?: string, createTime?: string}>} records 已映射的记录（含 createTime 墙上时间串）
 * @param {{days?: number, timezone: string, now?: Date}} options
 * @returns {{
 *   start: string, today: string, prevStart: string,
 *   points: Array<{key: string, label: string, amount: number}>,
 *   total: number, moneyIn: number, moneyOut: number,
 *   average: number, best: number|null, previous: number,
 *   count: number, max: number,
 * }}
 */
export const buildFundFlow = (records = [], { days = 14, timezone, now = new Date() } = {}) => {
  const windowDays = Math.max(1, Math.floor(Number(days) || 14))
  const today = siteTodayKey(timezone, now)
  const start = shiftDateKey(today, -(windowDays - 1))
  const prevStart = shiftDateKey(start, -windowDays)

  const buckets = new Map()
  for (let i = 0; i < windowDays; i += 1) {
    buckets.set(shiftDateKey(start, i), 0)
  }

  let moneyIn = 0
  let moneyOut = 0
  let total = 0
  let count = 0
  let previous = 0

  for (const record of records) {
    const key = wallClockDateKey(record?.createTime)
    const amount = Number(record?.changeAmount) || 0
    if (!key) continue
    if (key >= start && key <= today) {
      buckets.set(key, (buckets.get(key) ?? 0) + amount)
      total += amount
      count += 1
      if (amount > 0) moneyIn += amount
      else if (amount < 0) moneyOut += amount
    } else if (key >= prevStart && key < start) {
      previous += amount
    }
  }

  const points = [...buckets.entries()].map(([key, amount]) => ({
    key,
    label: formatDateKeyShort(key),
    amount,
  }))
  const maxAmount = Math.max(...points.map((p) => p.amount))
  const best = count > 0 ? maxAmount : null

  return {
    start,
    today,
    prevStart,
    points,
    total,
    moneyIn,
    moneyOut,
    average: total / windowDays,
    best,
    previous,
    count,
    // 全 0 时给 1，页面用它做除数不会出 NaN（柱子统一压成最小高度）。
    max: maxAmount > 0 ? maxAmount : 1,
  }
}

/**
 * 明细列表按站点日期分组（保持传进来的倒序）。
 *
 * @param {Array<{createTime: string}>} records 已映射的流水记录
 * @param {string} todayKey 站点「今天」的日期键（页面用 siteTodayKey 取）
 * @returns {Array<{date: string, items: Array<object>}>} 按日期分组（新在前）
 */
export const groupFundFlowRecords = (records = [], todayKey = '') => {
  const groups = []
  const index = new Map()
  for (const record of records) {
    const date = wallClockDateKey(record?.createTime) || todayKey
    if (!index.has(date)) {
      const group = { date, items: [] }
      index.set(date, group)
      groups.push(group)
    }
    index.get(date).items.push(record)
  }
  return groups
}
