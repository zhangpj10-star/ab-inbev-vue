import assert from 'node:assert/strict'
import test from 'node:test'

import {
  cappedElapsedDays,
  elapsedDaysSince,
  isProductCompleted,
  parseWallClock,
  progressPercent,
  siteHeaderMoment,
  siteWallClock,
} from './time.js'

// 测试全部传入固定的「站点现在」，不读时钟：以 Asia/Manila（UTC+8）为例，
// 2026-10-15T01:00:00Z 的墙上时间是 2026-10-15 09:00:00。
test('siteWallClock：把时刻换算成站点时区的墙上时间', () => {
  const wall = siteWallClock('Asia/Manila', new Date('2026-10-15T01:00:00Z'))
  assert.deepEqual(wall, { year: 2026, month: 10, day: 15, hour: 9, minute: 0, second: 0 })
})

test('siteWallClock：午夜归一成 0 点', () => {
  const wall = siteWallClock('Asia/Manila', new Date('2026-10-15T16:00:00Z'))
  assert.equal(wall.day, 16)
  assert.equal(wall.hour, 0)
})

test('parseWallClock：两种分隔符都吃，脏值返回 null', () => {
  assert.equal(parseWallClock('2026-10-01 08:00:00'), Date.UTC(2026, 9, 1, 8, 0, 0))
  assert.equal(parseWallClock('2026-10-01T08:00:00'), Date.UTC(2026, 9, 1, 8, 0, 0))
  assert.equal(parseWallClock(''), null)
  assert.equal(parseWallClock('not a time'), null)
  assert.equal(parseWallClock(null), null)
})

// 已过天数 = floor((站点现在 − purchaseTime) / 86400s)，两边同一墙上时间坐标系。
test('elapsedDaysSince：跨天边界与不足一天', () => {
  const tz = 'Asia/Manila'
  // 购买：2026-10-14 23:30（墙上）；现在：2026-10-15 09:00 ⇒ 差 9.5 小时 ⇒ 0 天
  assert.equal(elapsedDaysSince('2026-10-14 23:30:00', tz, new Date('2026-10-15T01:00:00Z')), 0)
  // 现在：2026-10-15 23:31 ⇒ 差 24 小时 1 分 ⇒ 1 天
  assert.equal(elapsedDaysSince('2026-10-14 23:30:00', tz, new Date('2026-10-15T15:31:00Z')), 1)
  // 刚购买（同一时刻）⇒ 0 天
  assert.equal(elapsedDaysSince('2026-10-15 09:00:00', tz, new Date('2026-10-15T01:00:00Z')), 0)
})

// 时间串解析失败或购买时间晚于现在（系统时钟漂移、脏数据）都返回 0，
// 不能返回负数——负数会画出一条倒退的进度条。
test('elapsedDaysSince：脏值与未来时间回落 0', () => {
  assert.equal(elapsedDaysSince('bad', 'Asia/Manila', new Date('2026-10-15T01:00:00Z')), 0)
  assert.equal(
    elapsedDaysSince('2026-10-20 09:00:00', 'Asia/Manila', new Date('2026-10-15T01:00:00Z')),
    0,
  )
})

// 进度展示用 min(elapsed, cycle)：超过周期的天数不能再往上加，
// 否则进度条会超过 100%。
test('cappedElapsedDays：截断到周期', () => {
  assert.equal(cappedElapsedDays(3, 100), 3)
  assert.equal(cappedElapsedDays(120, 100), 100)
  assert.equal(cappedElapsedDays(-5, 100), 0)
  assert.equal(cappedElapsedDays(7, 0), 0)
  assert.equal(cappedElapsedDays('4', '100'), 4)
})

// Running / Completed 判定：已过天数达到周期即完成。周期为 0（脏数据）不算完成，
// 免得整页订单被划进 Completed。
test('isProductCompleted：达到周期即完成', () => {
  assert.equal(isProductCompleted(99, 100), false)
  assert.equal(isProductCompleted(100, 100), true)
  assert.equal(isProductCompleted(130, 100), true)
  assert.equal(isProductCompleted(5, 0), false)
})

// 汇总进度环 = Σmin(已过, 周期) / Σ周期：空列表 0%，单条与多条都要对，
// 周期 ≤ 0 的脏数据不参与（不把分母撑大）。
test('progressPercent：Σmin(elapsed, cycle) / Σcycle', () => {
  assert.equal(progressPercent([]), 0)
  assert.equal(progressPercent([{ elapsed: 50, cycle: 100 }]), 50)
  assert.equal(
    progressPercent([
      { elapsed: 50, cycle: 100 },
      { elapsed: 100, cycle: 100 },
    ]),
    75,
  )
  // 超过周期截断：不加不截断的话进度会超过 100%
  assert.equal(progressPercent([{ elapsed: 999, cycle: 100 }]), 100)
  // 周期 0 的行被忽略，分母只剩下有效的那条
  assert.equal(
    progressPercent([
      { elapsed: 10, cycle: 0 },
      { elapsed: 25, cycle: 100 },
    ]),
    25,
  )
})

// 会员头日期问候：日期与时段都按站点时区的「现在」取，不能读浏览器本地时间。
// 2026-10-15T06:00:00Z 在马尼拉（UTC+8）是 10-15 14:00，属下午。
test('siteHeaderMoment：按站点时区给日期与时段', () => {
  const morning = siteHeaderMoment('Asia/Manila', new Date('2026-10-14T23:00:00Z'))
  assert.deepEqual(morning, { dateLabel: 'THU 15 OCT', period: 'morning' })

  const afternoon = siteHeaderMoment('Asia/Manila', new Date('2026-10-15T06:00:00Z'))
  assert.deepEqual(afternoon, { dateLabel: 'THU 15 OCT', period: 'afternoon' })

  const evening = siteHeaderMoment('Asia/Manila', new Date('2026-10-15T12:00:00Z'))
  assert.deepEqual(evening, { dateLabel: 'THU 15 OCT', period: 'evening' })

  // 同一时刻在 UTC 还是早上：时段跟着站点时区走。
  assert.equal(siteHeaderMoment('UTC', new Date('2026-10-15T06:00:00Z')).period, 'morning')
})
