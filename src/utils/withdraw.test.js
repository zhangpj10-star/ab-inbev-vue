import assert from 'node:assert/strict'
import test from 'node:test'

import {
  buildBankWithdrawOrderPayload,
  calcWithdrawFee,
  calcWithdrawFeeForNet,
  calcWithdrawNet,
  calcWithdrawServerTotal,
  mapWithdrawConfig,
  mapWithdrawOrder,
  withdrawOrderStatusKind,
} from './withdraw.js'

// 净额 = floor(毛额 × (100 − 费率) / 100)，费率是**毛额**百分比。
// 三方渠道只收整数净额，所以向下取整。
test('calcWithdrawNet：净额向下取整', () => {
  assert.equal(calcWithdrawNet(1000, 5), 950)
  assert.equal(calcWithdrawNet(1001, 5), 950) // 950.95 → 950
  assert.equal(calcWithdrawNet(100, 3), 97)
  assert.equal(calcWithdrawNet('500', '10'), 450)
})

// 费率 0：净额 = 毛额；费率 100：整笔都是手续费（净额 0，边界不允许出现。
// 代码里 >= 100 按「没有费率」处理，保持与 java01-vue 一字不差的行为）。
test('calcWithdrawNet：费率 0 / 100 的边界', () => {
  assert.equal(calcWithdrawNet(888, 0), 888)
  assert.equal(calcWithdrawNet(888, null), 888)
  assert.equal(calcWithdrawNet(888, 100), 888)
  assert.equal(calcWithdrawNet(0, 5), 0)
})

// fee = net × rate / (100 − rate)：服务端由净额反推手续费，展示层必须同公式，
// 否则会员看到的预览与实扣有差（取整后差 1 起）。
test('calcWithdrawFeeForNet：由净额反推手续费', () => {
  assert.equal(calcWithdrawFeeForNet(950, 5), 50)
  assert.equal(calcWithdrawFeeForNet(0, 5), 0)
  assert.equal(calcWithdrawFeeForNet(1000, 0), 0)
})

test('calcWithdrawFee：毛额对应的手续费与实扣一致', () => {
  // net(1000, 5) = 950，fee(950, 5) = 50 ⇒ 显示 50
  assert.equal(calcWithdrawFee(1000, 5), 50)
  // 费率 0 时无手续费
  assert.equal(calcWithdrawFee(1000, 0), 0)
})

test('mapWithdrawConfig：字段归一，非数组回落空', () => {
  const [item] = mapWithdrawConfig([
    { typeId: 1, typeName: 'Bank', minAmount: '100', maxAmount: '50000', serviceCharge: '5' },
  ])
  assert.equal(item.minAmount, 100)
  assert.equal(item.maxAmount, 50000)
  assert.equal(item.serviceCharge, 5)
  assert.deepEqual(mapWithdrawConfig(null), [])
})

// 服务端返回的是 orderNo/applyTime，没有 orderId/orderDate/typeName。
// 映射层必须兜住：日期空白与列表 key 不稳都是从这漏出来的。
test('mapWithdrawOrder：applyTime 兜底 orderDate', () => {
  const item = mapWithdrawOrder({ orderNo: 'W1', applyTime: '2026-10-01 10:00:00', orderStatus: 3 })
  assert.equal(item.orderId, 'W1')
  assert.equal(item.orderDate, '2026-10-01 10:00:00')
  assert.equal(item.orderStatus, 3)
})

// 有支付密码的账号才带 payPassword；服务端忽略 withdrawFee，保留字段只为请求形状不变。
test('buildBankWithdrawOrderPayload：支付密码按需附带', () => {
  const base = {
    type: { typeId: 1, typeCode: 'bank' },
    wallet: { bankName: 'GCash', bankCode: 'gc', fullRecipientName: 'A', bankAccountNumber: '9' },
    withdrawAmount: 950,
    withdrawFee: 50,
  }
  assert.deepEqual(buildBankWithdrawOrderPayload(base), {
    typeId: 1,
    typeCode: 'bank',
    bankName: 'GCash',
    bankCode: 'gc',
    fullRecipientName: 'A',
    bankAccountNumber: '9',
    withdrawAmount: 950,
    withdrawFee: 50,
  })
  const withPin = buildBankWithdrawOrderPayload({ ...base, payPassword: '1234' })
  assert.equal(withPin.payPassword, '1234')
})

// 提现单枚举：3 = 已完成、2 = 失败、其余（含 1 已派单未到账）= 处理中。
// 与充值单（1 成功 / 2 失败）不是同一套，禁止互换（§9-C10）。
test('withdrawOrderStatusKind：提现单枚举', () => {
  assert.equal(withdrawOrderStatusKind(3), 'success')
  assert.equal(withdrawOrderStatusKind('3'), 'success')
  assert.equal(withdrawOrderStatusKind(2), 'failed')
  assert.equal(withdrawOrderStatusKind(1), 'pending')
  assert.equal(withdrawOrderStatusKind(0), 'pending')
  assert.equal(withdrawOrderStatusKind(undefined), 'pending')
})

// 服务端拿 net + fee（毛额）对 min/max 判定（app/pay.go）。
// 毛额贴 min 且费率非 0 时，净额向下取整会让这个和掉到 min 之下——
// 前端用它预检并提示「略加大金额」，而不是让会员收一句 Invalid amount。
test('calcWithdrawServerTotal：服务端口径的毛额（min 边界会掉档）', () => {
  assert.equal(calcWithdrawServerTotal(100, 0), 100) // 费率 0：恒等
  assert.equal(calcWithdrawServerTotal(1000, 5), 1000) // 1000×0.95=950 整除
  assert.equal(calcWithdrawServerTotal(100, 3), 100)
  // min=101、费率 3%：net = floor(101×0.97) = 97，fee = 3，total = 100 < 101
  // —— 输入的毛额贴 min 也会被服务端 1021 拒，这正是要提示的场景。
  assert.equal(calcWithdrawServerTotal(101, 3), 100)
  // 稍加一点（102）就回到 101+：net = 98，fee = 98×3/97 ≈ 3.03 → 101.03
  assert.ok(calcWithdrawServerTotal(102, 3) >= 101)
})
