import assert from 'node:assert/strict'
import test from 'node:test'

import { mapDailySalaryInfo, mapPlayerInfo, mapSignBonusDetail, sanitizeGiftCode } from './mine.js'

test('mapPlayerInfo：字段归一与新老命名兼容', () => {
  const info = mapPlayerInfo({
    amount: 1234.5,
    phoneNumber: '9171234567',
    areaCode: '63',
    inviteCode: 'ABC123',
    playerId: 98765,
    hasPayPassword: 1,
  })
  assert.equal(info.amount, '1234.5')
  assert.equal(info.moblie, '9171234567')
  assert.equal(info.moblie_qu, '63')
  assert.equal(info.invitation, 'ABC123')
  assert.equal(info.playerId, '98765')
  assert.equal(info.hasPayPassword, true)

  const legacy = mapPlayerInfo({
    moblie: '9170000000',
    moblie_qu: '63',
    invitation: 'X',
    userid: 5,
  })
  assert.equal(legacy.moblie, '9170000000')
  assert.equal(legacy.invitation, 'X')
  assert.equal(legacy.userid, 5)
  assert.equal(mapPlayerInfo({}).amount, '0')
  assert.equal(mapPlayerInfo({}).hasPayPassword, false)
})

// enabled 缺字段按 true（fail-open）：宁可多显示一个空页面，
// 也不能因为一次请求失败把功能藏掉。
test('mapSignBonusDetail：enabled 缺字段按 true', () => {
  assert.equal(mapSignBonusDetail({}).enabled, true)
  assert.equal(mapSignBonusDetail({ enabled: false }).enabled, false)
  assert.equal(mapSignBonusDetail({ enabled: true }).enabled, true)

  const detail = mapSignBonusDetail({ isSign: 1, bonusAmount: '12.50' })
  assert.equal(detail.isSign, true)
  // 金额保留原串，避免 "12.50" 被折成 12.5 后展示层两位小数不一致。
  assert.equal(detail.bonusAmount, '12.50')
  assert.equal(mapSignBonusDetail({}).bonusAmount, '0')
  assert.equal(mapSignBonusDetail({}).isSign, false)
})

test('mapDailySalaryInfo：enabled fail-open 与字段归一', () => {
  assert.equal(mapDailySalaryInfo({}).enabled, true)
  assert.equal(mapDailySalaryInfo({ enabled: false }).enabled, false)

  const info = mapDailySalaryInfo({
    level: '2',
    totalInvestment: 10000,
    subordinateRecharge: '500',
    dailySalary: '30',
    nextLevel: 3,
    nextLevelInvestment: '20000',
    claimStatus: '1',
    dailyInvestment: '800',
    totalEarnings: '120',
    levelList: [{ level: 1 }],
  })
  assert.equal(info.level, 2)
  assert.equal(info.totalInvestment, '10000')
  // subordinateInvestment 兼容老字段 subordinateRecharge
  assert.equal(info.subordinateInvestment, '500')
  assert.equal(info.dailySalary, '30')
  assert.equal(info.nextLevel, 3)
  assert.equal(info.claimStatus, 1)
  assert.equal(info.levelList.length, 1)

  assert.equal(mapDailySalaryInfo({ subordinateInvestment: '900' }).subordinateInvestment, '900')
  assert.deepEqual(mapDailySalaryInfo({ levelList: 'bad' }).levelList, [])
  assert.equal(mapDailySalaryInfo({}).nextLevel, null)
})

// 会员从聊天记录粘出来的码常带空格与换行；小写也要在上屏时就收敛掉。
test('sanitizeGiftCode：去空白 + 转大写', () => {
  assert.equal(sanitizeGiftCode(' ab12 cd '), 'AB12CD')
  assert.equal(sanitizeGiftCode('ab\n12'), 'AB12')
  assert.equal(sanitizeGiftCode('WELCOME2026'), 'WELCOME2026')
  assert.equal(sanitizeGiftCode(''), '')
  assert.equal(sanitizeGiftCode(undefined), '')
})
