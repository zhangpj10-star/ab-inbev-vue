import assert from 'node:assert/strict'
import test from 'node:test'

import {
  calcRoiPercent,
  mapProduct,
  pickRoomFallback,
  resolveMilestones,
  resolveTotalIncome,
} from './product.js'

// 产品状态三态：0 启用（列表显示、可购买）、1 禁用（后端不下发）、
// 2 仅展示（列表显示、不可购买）。H5 只能用 islock + unavailable 表达「不可用」：
// islock 让卡片置灰并拦下点击，unavailable 决定按钮文案和点击提示。

test('状态 0：可购买', () => {
  const item = mapProduct({ productId: 7, productStatus: 0 })
  assert.equal(item.islock, '0')
  assert.equal(item.unavailable, false)
})

// 仅展示必须同时置灰和标记 unavailable；只改一个的话，会员看到的是
// 「点了没反应」（拦了点击但没提示）或者「点了弹购买框」（有提示但能点）。
test('状态 2：不可购买', () => {
  const item = mapProduct({ productId: 7, productStatus: 2 })
  assert.equal(item.islock, '1')
  assert.equal(item.unavailable, true)
})

// 三态是后端新加的字段，H5 与后端各自发布：老后端不带 productStatus 时
// 必须按可购买兜底，否则所有产品会在旧后端上集体变成「不可用」。
test('没有 productStatus 字段：按可购买兜底', () => {
  const item = mapProduct({ productId: 7 })
  assert.equal(item.islock, '0')
  assert.equal(item.unavailable, false)
})

test('字符串状态也能识别', () => {
  assert.equal(mapProduct({ productId: 7, productStatus: '2' }).unavailable, true)
  assert.equal(mapProduct({ productId: 7, productStatus: '0' }).unavailable, false)
})

test('兼容老命名字段，映射结果不变', () => {
  const item = mapProduct({
    id: 9,
    name: 'VIP1',
    imgurl: '/dui/pro/1.png',
    day: 100,
    day_income: '30',
    total_income: '3,000',
    price: '300',
  })
  assert.deepEqual(item, {
    id: '9',
    name: 'VIP1',
    productImages: '/dui/pro/1.png',
    day: '100',
    day_income: '30',
    total_income: '3,000',
    price: '300',
    islock: '0',
    unavailable: false,
    dailyPurchaseLimit: 0,
  })
})

// ---- 详情页的派生计算（规划书 §4.5） ----

// 预期合计优先取后端投影 totalIncome；老回包缺了这个字段用 daily × cycle 兜底，
// 两个都读不到回 0（页面据此不显示 ROI，而不是显示一个编出来的数）。
test('resolveTotalIncome：优先投影值，缺失时 daily × cycle 兜底', () => {
  assert.equal(resolveTotalIncome({ total_income: '6000', day_income: '60', day: '100' }), 6000)
  assert.equal(resolveTotalIncome({ day_income: '60', day: '100' }), 6000)
  assert.equal(resolveTotalIncome({ total_income: '0', day_income: '60', day: '100' }), 6000)
  assert.equal(resolveTotalIncome({ total_income: 'abc' }), 0)
  assert.equal(resolveTotalIncome({}), 0)
})

// ROI = total_income / price × 100，保留 1 位小数；price 为 0 时不可计算（null），
// 不能返回 Infinity 让页面把「ROI Infinity%」渲染出来。
test('calcRoiPercent：一位小数，price 为 0 时不可计算', () => {
  assert.equal(calcRoiPercent('200', '6000'), 3000)
  assert.equal(calcRoiPercent('1000', '3220'), 322)
  assert.equal(calcRoiPercent('300', '1000'), 333.3)
  assert.equal(calcRoiPercent(0, '6000'), null)
  assert.equal(calcRoiPercent('', '6000'), null)
  assert.equal(calcRoiPercent('200', ''), null)
  assert.equal(calcRoiPercent('200', '0'), null)
})

// 里程碑 7 / 15 / 全周期：天数按 min(n, cycle) 截断且去重，
// 周期只有 5 天时不能排出「7 天」「15 天」这种不可能到达的点。
test('resolveMilestones：截断到周期并去重', () => {
  assert.deepEqual(resolveMilestones({ day: '100', day_income: '60' }), [
    { days: 7, amount: 420 },
    { days: 15, amount: 900 },
    { days: 100, amount: 6000 },
  ])
  assert.deepEqual(resolveMilestones({ day: '5', day_income: '10' }), [{ days: 5, amount: 50 }])
  assert.deepEqual(resolveMilestones({ day: '10', day_income: '10' }), [
    { days: 7, amount: 70 },
    { days: 10, amount: 100 },
  ])
  assert.deepEqual(resolveMilestones({ day: '0', day_income: '10' }), [])
  assert.deepEqual(resolveMilestones({}), [])
})

// 兜底房间图轮换：不能因为取模/入参异常返回空串（空串 = 卡片上直接没有图）。
test('pickRoomFallback：按序轮换，异常入参回退第一张', () => {
  const rooms = ['a.svg', 'b.svg', 'c.svg']
  assert.equal(pickRoomFallback(rooms, 0), 'a.svg')
  assert.equal(pickRoomFallback(rooms, 1), 'b.svg')
  assert.equal(pickRoomFallback(rooms, 3), 'a.svg')
  assert.equal(pickRoomFallback(rooms, -1), 'b.svg')
  assert.equal(pickRoomFallback(rooms, NaN), 'a.svg')
  assert.equal(pickRoomFallback([], 0), '')
  assert.equal(pickRoomFallback(undefined, 0), '')
})
