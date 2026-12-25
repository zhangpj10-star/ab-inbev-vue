import assert from 'node:assert/strict'
import test from 'node:test'

import {
  mapRechargeApply,
  mapRechargeChannel,
  mapRechargeConfig,
  mapRechargeOrder,
  rechargeOrderStatusKind,
} from './recharge.js'

// 服务端返回的是**扁平数组**：每行一个「通道 × 支付方式」组合。以前按
// type.payChannelDetails 取通道（另一版服务端的形状），结果每一行都被当成一个
// 支付方式，通道一个都解析不出来，最小/最大金额回落成 0。
test('扁平数组按 typeId 归拢成「支付方式 → 通道」两级', () => {
  const list = [
    {
      typeId: 1,
      typeName: 'GCash',
      typeCode: 'gcash',
      channelId: 11,
      channelName: 'Line A',
      channelCode: 'la',
      rechargeMinAmount: 100,
      rechargeMaxAmount: 50000,
    },
    {
      typeId: 2,
      typeName: 'Maya',
      typeCode: 'maya',
      channelId: 21,
      channelName: 'Line B',
      channelCode: 'lb',
      rechargeMinAmount: 200,
      rechargeMaxAmount: 30000,
    },
    {
      typeId: 1,
      typeName: 'GCash',
      typeCode: 'gcash',
      channelId: 12,
      channelName: 'Line C',
      channelCode: 'lc',
      rechargeMinAmount: 100,
      rechargeMaxAmount: 50000,
    },
  ]
  const { types, channels } = mapRechargeConfig(list)
  assert.equal(types.length, 2)
  assert.equal(types[0].typeName, 'GCash')
  assert.equal(types[0].channels.length, 2)
  assert.equal(types[1].typeName, 'Maya')
  assert.equal(channels.length, 3)
})

// 排序字段是 sort，不是 rechargeSort。读错的后果是所有通道排序都是 0，
// 顺序退化成后端返回的顺序——看起来"能用"，所以一直没被发现。
test('sort 字段生效（新字段名 rechargeSort 也认）', () => {
  const list = [
    { typeId: 1, channelId: 1, channelName: 'C', sort: 30 },
    { typeId: 1, channelId: 2, channelName: 'A', sort: 10 },
    { typeId: 1, channelId: 3, channelName: 'B', rechargeSort: 20 },
  ]
  const { types, channels } = mapRechargeConfig(list)
  assert.deepEqual(
    types[0].channels.map((c) => c.channelName),
    ['A', 'B', 'C'],
  )
  assert.deepEqual(
    channels.map((c) => c.channelName),
    ['A', 'B', 'C'],
  )
})

// 服务端这一列是 varchar，原样透传不解析（pay_channel_config.fixed_amount）。
// "100,500,1000" 与 "[100,500,1000]" 两种写法都要吃下，空值得到空数组。
test('fixedAmount 字符串解析成数组', () => {
  assert.deepEqual(
    mapRechargeChannel({ fixedAmount: '100,500,1000' }).fixedAmount,
    [100, 500, 1000],
  )
  assert.deepEqual(
    mapRechargeChannel({ fixedAmount: '[100,500,1000]' }).fixedAmount,
    [100, 500, 1000],
  )
  assert.deepEqual(mapRechargeChannel({ fixedAmount: '' }).fixedAmount, [])
  assert.deepEqual(mapRechargeChannel({}).fixedAmount, [])
  assert.deepEqual(mapRechargeChannel({ fixedAmount: [100, '200'] }).fixedAmount, [100, 200])
  // 负号也是分隔符（按非数字切分）："-5" 会被切成 5 保留；0 被过滤掉。
  // 这是 java01-vue 的原样行为，服务端不会配负数面额，不做额外收紧。
  assert.deepEqual(mapRechargeChannel({ fixedAmount: '0,-5,100' }).fixedAmount, [5, 100])
})

test('充值单映射：orderStatus 数字归一，金额保留原串（与 M4 团队明细同一取向）', () => {
  const item = mapRechargeOrder({ orderNo: 'R1', orderStatus: '1', rechargeAmount: '500.00' })
  assert.equal(item.orderNo, 'R1')
  assert.equal(item.orderStatus, 1)
  assert.equal(item.rechargeAmount, '500.00')
  assert.equal(mapRechargeOrder({}).orderStatus, 0)
  assert.equal(mapRechargeOrder({}).rechargeAmount, '0')
})

// 申诉单状态：0 审核中 / 1 通过 / 2 拒绝；remark 是运营写给会员的理由。
test('申诉单映射：checkStatus / remark / 金额原串', () => {
  const item = mapRechargeApply({
    id: 5,
    checkStatus: '2',
    remark: 'proof invalid',
    rechargeAmount: '1500.00',
  })
  assert.equal(item.id, 5)
  assert.equal(item.checkStatus, 2)
  assert.equal(item.remark, 'proof invalid')
  assert.equal(item.rechargeAmount, '1500.00')
  assert.equal(mapRechargeApply({}).checkStatus, 0)
  assert.equal(mapRechargeApply({}).rechargeAmount, '0')
})

// 充值单枚举：1 = 已支付（成功）、2 = 失败、其余（0 待支付）= 待处理。
// 与提现单（3 成功 / 2 失败）不是同一套，禁止互换（§9-C10）。
test('rechargeOrderStatusKind：充值单枚举', () => {
  assert.equal(rechargeOrderStatusKind(1), 'success')
  assert.equal(rechargeOrderStatusKind('1'), 'success')
  assert.equal(rechargeOrderStatusKind(2), 'failed')
  assert.equal(rechargeOrderStatusKind(0), 'pending')
  assert.equal(rechargeOrderStatusKind(3), 'pending') // 3 不是充值单的状态
  assert.equal(rechargeOrderStatusKind(undefined), 'pending')
})
