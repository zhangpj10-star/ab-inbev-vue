/**
 * 站点时区「已过天数」推算（规划书 §4.5）。
 *
 * 背景：后端返回的 `purchaseTime`（映射后叫 `createtime`）**已经是站点本地
 * 墙上时间串**（Go 侧 to_char(<列> AT TIME ZONE <站点时区>)），前端禁止再做
 * 时区换算。本模块的派生计算用 Intl 取「站点时区的现在」，与墙上时间串放在
 * **同一个坐标系**里相减（两边都按「日历数值」当 UTC 处理），不做 UTC 往返。
 *
 * 这个模块刻意不 import 任何东西：规则要能被 `node --test` 直接跑（测试传入
 * 固定的「站点现在」，不读时钟）。
 */

const DAY_MS = 86_400_000

/**
 * 取某个时刻在指定时区的墙上时间各部分（年/月/日/时/分/秒）。
 *
 * @param {string} timezone IANA 时区名（如 Asia/Manila）
 * @param {Date} [now] 要换算的时刻，默认当前时间
 * @returns {{year: number, month: number, day: number, hour: number, minute: number, second: number}}
 */
export function siteWallClock(timezone, now = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  })
  const parts = {}
  for (const part of formatter.formatToParts(now)) {
    if (part.type !== 'literal') parts[part.type] = Number(part.value)
  }
  return {
    year: parts.year,
    month: parts.month,
    day: parts.day,
    // 个别引擎在午夜会给出 24 点，归一到 0。
    hour: parts.hour % 24,
    minute: parts.minute,
    second: parts.second,
  }
}

/**
 * 把「墙上时间」各部分换算成可相减的毫秒数。
 *
 * 按 UTC 构造只是借用它的纯算术能力——两边用同一把尺子，差值才是「墙上时间
 * 之差」，与真实时区无关。
 *
 * @param {{year: number, month: number, day: number, hour?: number, minute?: number, second?: number}} parts
 * @returns {number} 毫秒时间戳（日历数值坐标）
 */
function wallClockMs(parts) {
  return Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour ?? 0,
    parts.minute ?? 0,
    parts.second ?? 0,
  )
}

/**
 * 解析后端下发的墙上时间串（`YYYY-MM-DD HH:mm:ss`，也兼容 ISO 的 T 分隔）。
 *
 * @param {string} value 墙上时间串
 * @returns {number|null} 毫秒时间戳（日历数值坐标）；解析不了返回 null
 */
export function parseWallClock(value) {
  const match = String(value ?? '').match(
    /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?/,
  )
  if (!match) return null
  const [, year, month, day, hour, minute, second] = match
  return wallClockMs({
    year: Number(year),
    month: Number(month),
    day: Number(day),
    hour: Number(hour),
    minute: Number(minute),
    second: Number(second ?? 0),
  })
}

/**
 * 产品已过天数：`floor((站点现在 − purchaseTime) / 86400s)`。
 *
 * 后端口径允许 ±1 天（到期由收益任务一天一置位），这里只用于 UI 的
 * 分组与进度展示；汇总数字以 `queryMyProduct` 的 `productCount` 为准。
 * 时间串解析失败或购买时间晚于现在（系统时钟漂移、脏数据）都返回 0。
 *
 * @param {string} purchaseTime 墙上时间串（映射后的 createtime）
 * @param {string} timezone 站点时区（tenant.timezone）
 * @param {Date} [now] 「站点现在」的参照时刻，默认当前时间（测试传固定值）
 * @returns {number} 已过天数（≥0）
 */
export function elapsedDaysSince(purchaseTime, timezone, now = new Date()) {
  const startMs = parseWallClock(purchaseTime)
  if (startMs == null) return 0
  const nowMs = wallClockMs(siteWallClock(timezone, now))
  const diff = Math.floor((nowMs - startMs) / DAY_MS)
  return diff > 0 ? diff : 0
}

/**
 * 进度用的已过天数：截断到周期天数（`min(elapsed, cycle)`），避免进度条超过 100%。
 *
 * @param {number} elapsed 已过天数
 * @param {number} cycle 周期天数（earningCycle）
 * @returns {number} 被周期截断后的天数
 */
export function cappedElapsedDays(elapsed, cycle) {
  const days = Math.max(0, Math.floor(Number(elapsed) || 0))
  const total = Math.max(0, Math.floor(Number(cycle) || 0))
  return Math.min(days, total)
}

/**
 * 产品是否已完成（用于 Running / Completed 分组）。
 *
 * @param {number} elapsed 已过天数
 * @param {number} cycle 周期天数
 * @returns {boolean} 已过天数达到周期即视为完成
 */
export function isProductCompleted(elapsed, cycle) {
  const total = Math.floor(Number(cycle) || 0)
  if (total <= 0) return false
  return Math.max(0, Math.floor(Number(elapsed) || 0)) >= total
}

/**
 * 汇总进度环的百分比（规划书 §4.4.7）：`Σ min(已过天数, 周期) / Σ 周期`。
 *
 * 周期 ≤ 0 的行不参与（脏数据不把分母撑大）；空列表（分母 0）返回 0%。
 * 只用于 UI 展示，后端口径（whether_expiry）允许 ±1 天差。
 *
 * @param {Array<{elapsed: number, cycle: number}>} pairs 每条持仓的已过天数与周期
 * @returns {number} 0–100 的整数百分比
 */
export function progressPercent(pairs = []) {
  let done = 0
  let total = 0
  for (const item of pairs) {
    const cycle = Math.floor(Number(item?.cycle) || 0)
    if (cycle <= 0) continue
    total += cycle
    done += cappedElapsedDays(item?.elapsed, cycle)
  }
  if (total <= 0) return 0
  return Math.round((done / total) * 100)
}

/**
 * 会员头的日期问候（规划书 §4.4.4：日期与问候语用站点时区的「今天」）。
 *
 * 返回 `{ dateLabel, period }`：dateLabel 形如 `THU 15 OCT`（mono 大写展示），
 * period 是 `morning / afternoon / evening`——页面用它拼 i18n 的问候语 key，
 * 不在这个零依赖模块里拼整句英文（文案必须全部走 i18n）。
 *
 * @param {string} timezone IANA 时区名（如 Asia/Manila）
 * @param {Date} [now] 参照时刻，默认当前时间（测试传固定值）
 * @returns {{dateLabel: string, period: string}}
 */
export function siteHeaderMoment(timezone, now = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  })
  const parts = {}
  for (const part of formatter.formatToParts(now)) {
    if (part.type !== 'literal') parts[part.type] = part.value
  }
  const { hour } = siteWallClock(timezone, now)
  const period = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening'
  return {
    dateLabel: `${String(parts.weekday).toUpperCase()} ${parts.day} ${String(parts.month).toUpperCase()}`,
    period,
  }
}
