import assert from 'node:assert/strict'
import test from 'node:test'

import {
  RULE_ABOUT_US,
  RULE_RECHARGE,
  RULE_SALARY,
  RULE_TEAM,
  RULE_WITHDRAW,
} from './ruleClassify.js'

// 这些数字是和数据库里已有内容的约定，不能随手改：改了对应页面就会显示另一类
// 规则的内容，而那看起来像内容写错了、不像编号错了。
test('分类编号与库里已有内容的约定一致', () => {
  assert.equal(RULE_RECHARGE, 1, '1 号在库里是充值规则')
  assert.equal(RULE_WITHDRAW, 2, '2 号在库里是提现规则')
  assert.equal(RULE_SALARY, 3, '3 号在库里是薪资规则')
})

test('关于我们不能再读提现规则那一号', () => {
  assert.equal(RULE_ABOUT_US, 4)
  assert.notEqual(RULE_ABOUT_US, RULE_WITHDRAW)
})

test('编号互不相同（RULE_RECHARGE 由平台规则与公告弹窗刻意共用）', () => {
  const all = [RULE_RECHARGE, RULE_WITHDRAW, RULE_SALARY, RULE_ABOUT_US, RULE_TEAM]
  assert.equal(new Set(all).size, all.length)
})

test('都是正整数', () => {
  for (const value of [RULE_RECHARGE, RULE_WITHDRAW, RULE_SALARY, RULE_ABOUT_US, RULE_TEAM]) {
    assert.ok(Number.isInteger(value) && value > 0)
  }
})
