import assert from 'node:assert/strict'
import test from 'node:test'

import {
  mapTeamDetailStats,
  maskPhoneNumber,
  formatRatePercent,
  mapTeamInfo,
  mapTeamMember,
} from './myteam.js'

// promoteList 是三级聚合行；每一级的 earnings 与 commissionRate 分开取。
// 佣金率另有一条老后端的兜底链（nextRate/secondRate/thirdRate）——
// 缺了它团队页的费率会全是 0，而屏幕上看起来只是「还没有佣金」。
test('mapTeamInfo：promoteList 的 earnings / commissionRate 优先', () => {
  const info = mapTeamInfo({
    allLevel: 12,
    totalCommission: '345.6',
    promoteList: [
      { layer: 1, level: 5, earnings: '100', commissionRate: '35' },
      { layer: 2, level: 4, earnings: '80', commissionRate: '2' },
      { layer: 3, level: 3, earnings: '60', commissionRate: '1' },
    ],
  })
  assert.equal(info.all_team_count, '12')
  assert.equal(info.all_team_income, '345.6')
  assert.equal(info.task1_count, '5')
  assert.equal(info.task2_count, '4')
  assert.equal(info.task3_count, '3')
  assert.equal(info.lv1_team_income, '100')
  assert.equal(info.lv2_team_income, '80')
  assert.equal(info.lv3_team_income, '60')
  assert.equal(info.lv1_rate, '35')
  assert.equal(info.lv2_rate, '2')
  assert.equal(info.lv3_rate, '1')
})

test('mapTeamInfo：费率走 nextRate / secondRate / thirdRate 兜底', () => {
  const info = mapTeamInfo({ nextRate: '30', secondRate: '3', thirdRate: '1' })
  assert.equal(info.lv1_rate, '30')
  assert.equal(info.lv2_rate, '3')
  assert.equal(info.lv3_rate, '1')
})

test('mapTeamInfo：字段缺失全部回落 0 / 空数组', () => {
  const info = mapTeamInfo({})
  assert.equal(info.all_team_count, '0')
  assert.equal(info.all_team_income, '0')
  assert.equal(info.lv1_rate, '0')
  assert.equal(info.lv1_team_income, '0')
  assert.equal(mapTeamInfo({ promoteList: 'bad' }).task1_count, '0')
})

// all_team_income 兼容 totalEarnings（老的队列表列名）。
test('mapTeamInfo：totalCommission 缺省时用 totalEarnings', () => {
  assert.equal(mapTeamInfo({ totalEarnings: '99' }).all_team_income, '99')
})

test('mapTeamMember：手机号与充值额', () => {
  const member = mapTeamMember({
    phoneNumber: '9171234567',
    rechargeAmount: '1500.00',
    createTime: 'x',
  })
  assert.equal(member.phoneNumber, '9171234567')
  // 金额保留原串（"1500.00"），不折成 1500（展示层两位小数不做二次换算）。
  assert.equal(member.rechargeAmount, '1500.00')
  assert.equal(member.id, '9171234567-x')
  assert.equal(mapTeamMember({}).rechargeAmount, '0')
})

test('mapTeamDetailStats：各层人数归一、金额保留原串', () => {
  const stats = mapTeamDetailStats({
    nextLevel: '3',
    nextAmount: '10.00',
    secondLevel: '2',
    secondAmount: '20.50',
    thirdLevel: '1',
    thirdAmount: '30.00',
  })
  assert.deepEqual(stats, {
    nextLevel: 3,
    nextAmount: '10.00',
    secondLevel: 2,
    secondAmount: '20.50',
    thirdLevel: 1,
    thirdAmount: '30.00',
  })
})

// 打码示例直接来自规划书 §4.4.9：9171234567 → 917****567。
test('maskPhoneNumber：保留前 3 后 3、按被遮位数打星', () => {
  assert.equal(maskPhoneNumber('9171234567'), '917****567')
  assert.equal(maskPhoneNumber('12345678901'), '123*****901')
  assert.equal(maskPhoneNumber(''), '')
  assert.equal(maskPhoneNumber(undefined), '')
  // 短号没有「前 3 后 3」可留，整串打掉，不留可辨认片段。
  assert.equal(maskPhoneNumber('123456'), '******')
})

test('formatRatePercent：35.00 → 35%、0 / 缺失 → —', () => {
  assert.equal(formatRatePercent('35.00'), '35%')
  assert.equal(formatRatePercent('2.00'), '2%')
  assert.equal(formatRatePercent(2.5), '2.5%')
  assert.equal(formatRatePercent('0'), '—')
  assert.equal(formatRatePercent('0.00'), '—')
  assert.equal(formatRatePercent(undefined), '—')
  assert.equal(formatRatePercent('bad'), '—')
})
