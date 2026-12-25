import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  mapBankCard,
  mapPlayerWalletList,
  formatBankCardLabel,
  matchWithdrawWallet,
  mapBankOption,
  buildBankWalletPayload,
} from './wallet.js'

/**
 * 收款账户映射的契约测试（规划书 §2.5.3 对纯函数的要求）。
 *
 * 这些映射与 java01-vue 的 api/wallet.js 逐行对齐，M3 的
 * `/bank-card`、`/bank-card/add`、`/withdraw` 都读它们。
 */

test('mapBankCard：字段归一，accountType 缺省 digits、银行名回落 bankCode', () => {
  assert.deepEqual(mapBankCard({ id: 7, bankCode: 'GCASH', bankAccountNumber: '9171234567' }), {
    id: 7,
    bankCode: 'GCASH',
    bankName: 'GCASH',
    fullRecipientName: '',
    bankAccountNumber: '9171234567',
    accountType: 'digits',
  })
  // 有 bankName 时优先它，accountType 原样保留（email/text 不是 digits）
  assert.equal(
    mapBankCard({ bankCode: 'PIX', bankName: 'PIX', accountType: 'email' }).accountType,
    'email',
  )
})

test('mapPlayerWalletList：bankCard 缺失回落空数组，逐条映射', () => {
  assert.deepEqual(mapPlayerWalletList(), { bankCard: [] })
  assert.deepEqual(mapPlayerWalletList({}), { bankCard: [] })
  const { bankCard } = mapPlayerWalletList({ bankCard: [{ bankCode: 'BDO' }] })
  assert.equal(bankCard.length, 1)
  assert.equal(bankCard[0].bankName, 'BDO')
})

test('formatBankCardLabel：只露后 4 位，短号不掩码', () => {
  assert.equal(
    formatBankCardLabel({ bankName: 'BDO', bankAccountNumber: '1234567890' }),
    'BDO (****7890)',
  )
  assert.equal(formatBankCardLabel({ bankName: 'BDO', bankAccountNumber: '1234' }), 'BDO (1234)')
  // 没有银行名时只显示掩码后的号
  assert.equal(formatBankCardLabel({ bankAccountNumber: '1234567890' }), '****7890')
  assert.equal(formatBankCardLabel(null), '')
})

test('mapBankOption：银行下拉项与 mapBankCard 同一份归一规则', () => {
  assert.deepEqual(mapBankOption({ bankCode: 'MAYA' }), {
    bankCode: 'MAYA',
    bankName: 'MAYA',
    accountType: 'digits',
  })
})

test('matchWithdrawWallet：只认本人当前有效卡，别人的缓存不匹配', () => {
  const bound = [
    { id: 7, bankAccountNumber: '0718178440' },
    { id: 8, bankAccountNumber: '1111222233' },
  ]
  // 按 id 选回上次那张。
  assert.equal(matchWithdrawWallet(bound, { id: 7 })?.id, 7)
  // 重新绑卡后 id 会变，按卡号仍能选回本人卡。
  assert.equal(matchWithdrawWallet(bound, { id: 99, bankAccountNumber: '0718178440' })?.id, 7)
  // 缓存里是别的会员的卡：本人列表里没有，不能匹配。
  assert.equal(matchWithdrawWallet(bound, { id: 99, bankAccountNumber: '9999999999' }), null)
  assert.equal(matchWithdrawWallet(bound, null), null)
  assert.equal(matchWithdrawWallet(undefined, { id: 7 }), null)
})

test('buildBankWalletPayload：walletType 恒为银行卡（= api/wallet.js 的 WALLET_TYPE.BANK）', () => {
  const payload = buildBankWalletPayload({
    bankName: 'BDO',
    bankCode: 'BDO',
    fullRecipientName: 'A Cruz',
    bankAccountNumber: '1234567890',
  })
  assert.deepEqual(payload, {
    walletType: 1,
    bankName: 'BDO',
    bankCode: 'BDO',
    fullRecipientName: 'A Cruz',
    bankAccountNumber: '1234567890',
  })
})
