import assert from 'node:assert/strict'
import test from 'node:test'

import { mapMyProduct } from './myProduct.js'

// 后端返回的 purchaseTime 已经是站点本地墙上时间串，映射层只透传、不做换算。
// 老字段名 createtime 的兼容分支必须保留：某些后端版本只回 createtime，
// 丢掉兜底后行内日期为空，进度条会按「刚购买」算。

test('purchaseTime 优先，createtime 兜底', () => {
  assert.equal(
    mapMyProduct({ purchaseTime: '2026-10-01 08:00:00', createtime: '2020-01-01 00:00:00' })
      .createtime,
    '2026-10-01 08:00:00',
  )
  assert.equal(
    mapMyProduct({ createtime: '2026-10-02 09:30:00' }).createtime,
    '2026-10-02 09:30:00',
  )
  assert.equal(mapMyProduct({}).createtime, '')
})

// 行内 totalEarnings 是「预期合计」（daily × cycle 的投影），映射到 all_income；
// 与汇总卡的 totalEarnings（已赚合计）语义不同，UI 文案必须区分。
test('all_income 取预期合计，兼容 all_income / total_income 老字段', () => {
  assert.equal(mapMyProduct({ totalEarnings: '3000' }).all_income, '3000')
  assert.equal(mapMyProduct({ all_income: '2500' }).all_income, '2500')
  assert.equal(mapMyProduct({ total_income: '1800' }).all_income, '1800')
})

test('其余字段按新命名优先、老命名兜底', () => {
  const item = mapMyProduct({
    productId: 9,
    productName: 'Plan A',
    productImage: '/uploads/admin/a.jpg',
    productPrice: '300',
    dailyEarnings: '30',
    earningCycle: '100',
  })
  assert.deepEqual(item, {
    id: '9',
    name: 'Plan A',
    productImages: '/uploads/admin/a.jpg',
    price: '300',
    dayincome: '30',
    all_income: '',
    allday: '100',
    createtime: '',
  })

  const legacy = mapMyProduct(
    {
      id: 3,
      name: 'Old',
      price: '150',
      day_income: '15',
      all_income: '1500',
      day: '100',
    },
    4,
  )
  assert.equal(legacy.id, '3')
  assert.equal(legacy.name, 'Old')
  assert.equal(legacy.price, '150')
  assert.equal(legacy.dayincome, '15')
  assert.equal(legacy.all_income, '1500')
  assert.equal(legacy.allday, '100')
})

test('id 缺失时用下标兜底，保证列表 key 稳定', () => {
  assert.equal(mapMyProduct({}, 7).id, '7')
})
