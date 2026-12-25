import assert from 'node:assert/strict'
import test from 'node:test'

import {
  buildFundFlow,
  formatDateKeyShort,
  groupFundFlowRecords,
  shiftDateKey,
  siteTodayKey,
  wallClockDateKey,
} from './fundFlow.js'

// 固定参照时刻：2026-10-15T04:00:00Z = Asia/Manila 2026-10-15 12:00（UTC+8）。
const NOW = new Date('2026-10-15T04:00:00Z')
const TZ = 'Asia/Manila'

test('wallClockDateKey：只取墙上时间串的日期部分', () => {
  assert.equal(wallClockDateKey('2026-10-15 09:30:00'), '2026-10-15')
  assert.equal(wallClockDateKey('2026-10-14T23:59:59'), '2026-10-14')
  assert.equal(wallClockDateKey(''), '')
  assert.equal(wallClockDateKey(null), '')
})

test('siteTodayKey：按站点时区取「今天」（UTC 深夜已是马尼拉的次日）', () => {
  // 2026-10-14T20:00:00Z 在 Manila 是 10-15 04:00
  assert.equal(siteTodayKey(TZ, new Date('2026-10-14T20:00:00Z')), '2026-10-15')
  // 2026-10-14T15:00:00Z 在 Manila 还是 10-14 23:00
  assert.equal(siteTodayKey(TZ, new Date('2026-10-14T15:00:00Z')), '2026-10-14')
  assert.equal(siteTodayKey(TZ, NOW), '2026-10-15')
})

test('shiftDateKey：纯日历加减（跨月、跨年）', () => {
  assert.equal(shiftDateKey('2026-10-15', -13), '2026-10-02')
  assert.equal(shiftDateKey('2026-10-01', -1), '2026-09-30')
  assert.equal(shiftDateKey('2026-01-01', -1), '2025-12-31')
  assert.equal(shiftDateKey('2026-10-15', 1), '2026-10-16')
})

test('formatDateKeyShort：日历数值直接渲染，不做时区换算', () => {
  assert.equal(formatDateKeyShort('2026-10-02'), '2 Oct')
  assert.equal(formatDateKeyShort('2026-09-12'), '12 Sep')
})

test('buildFundFlow：14D 窗口内的记录聚合到各自的站点日', () => {
  const records = [
    { changeAmount: 50, createTime: '2026-10-15 09:00:00' },
    { changeAmount: 20, createTime: '2026-10-15 10:00:00' },
    { changeAmount: -30, createTime: '2026-10-14 22:00:00' },
    // 窗口之前（10-02 起为 14D 窗口）：属于上一周期
    { changeAmount: 15, createTime: '2026-10-01 12:00:00' },
    // 更早：窗口与上一周期之外，不参与
    { changeAmount: 999, createTime: '2026-09-01 12:00:00' },
  ]
  const flow = buildFundFlow(records, { days: 14, timezone: TZ, now: NOW })

  assert.equal(flow.start, '2026-10-02')
  assert.equal(flow.today, '2026-10-15')
  assert.equal(flow.prevStart, '2026-09-18')
  assert.equal(flow.points.length, 14)
  assert.equal(flow.points[0].key, '2026-10-02')
  assert.equal(flow.points[13].key, '2026-10-15')

  const byKey = Object.fromEntries(flow.points.map((p) => [p.key, p.amount]))
  assert.equal(byKey['2026-10-15'], 70)
  assert.equal(byKey['2026-10-14'], -30)
  assert.equal(byKey['2026-10-02'], 0)

  assert.equal(flow.total, 40)
  assert.equal(flow.moneyIn, 70)
  assert.equal(flow.moneyOut, -30)
  assert.equal(flow.count, 3)
  assert.equal(flow.best, 70)
  assert.equal(flow.previous, 15)
  assert.equal(flow.average, 40 / 14)
  assert.equal(flow.max, 70)
})

test('buildFundFlow：7D 窗口与上一周期边界（今天含在内）', () => {
  const records = [
    { changeAmount: 5, createTime: '2026-10-09 00:00:00' }, // 7D 窗口第一天
    { changeAmount: 7, createTime: '2026-10-08 23:59:59' }, // 上一周期最后一天
    { changeAmount: 9, createTime: '2026-10-02 00:00:00' }, // 上一周期第一天
    { changeAmount: 11, createTime: '2026-10-01 23:59:59' }, // 再往前一天，不算
  ]
  const flow = buildFundFlow(records, { days: 7, timezone: TZ, now: NOW })
  assert.equal(flow.start, '2026-10-09')
  assert.equal(flow.prevStart, '2026-10-02')
  assert.equal(flow.total, 5)
  assert.equal(flow.previous, 7 + 9)
})

test('buildFundFlow：无数据时 best 为 null、max 兜 1（不做除数 0）', () => {
  const flow = buildFundFlow([], { days: 7, timezone: TZ, now: NOW })
  assert.equal(flow.count, 0)
  assert.equal(flow.best, null)
  assert.equal(flow.total, 0)
  assert.equal(flow.max, 1)
  assert.equal(flow.points.length, 7)
})

test('groupFundFlowRecords：按日期分组、保持倒序、坏日期落今天', () => {
  const groups = groupFundFlowRecords(
    [
      { createTime: '2026-10-15 09:00:00', description: 'a' },
      { createTime: '2026-10-15 08:00:00', description: 'b' },
      { createTime: '2026-10-13 08:00:00', description: 'c' },
      { createTime: '', description: 'd' },
    ],
    '2026-10-15',
  )
  assert.deepEqual(
    groups.map((g) => g.date),
    ['2026-10-15', '2026-10-13'],
  )
  assert.equal(groups[0].items.length, 3)
  assert.equal(groups[0].items[2].description, 'd')
  assert.equal(groups[1].items[0].description, 'c')
})
