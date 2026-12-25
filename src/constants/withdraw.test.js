import assert from 'node:assert/strict'
import test from 'node:test'

import { WITHDRAW_QUICK_AMOUNTS, filterWithdrawQuickAmounts } from './withdraw.js'

test('WITHDRAW_QUICK_AMOUNTS：参考站四档常量', () => {
  assert.deepEqual(WITHDRAW_QUICK_AMOUNTS, [100, 500, 1000, 5000])
})

test('filterWithdrawQuickAmounts：按毛额区间过滤', () => {
  assert.deepEqual(filterWithdrawQuickAmounts(100, 500000), [100, 500, 1000, 5000])
  assert.deepEqual(filterWithdrawQuickAmounts(1000, 500000), [1000, 5000])
  assert.deepEqual(filterWithdrawQuickAmounts(0, 0), [100, 500, 1000, 5000])
})

test('filterWithdrawQuickAmounts：过滤后为空（min 高于所有档位）', () => {
  assert.deepEqual(filterWithdrawQuickAmounts(6000, 50000), [])
  assert.deepEqual(filterWithdrawQuickAmounts(200, 300), [])
})
