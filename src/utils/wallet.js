/**
 * 收款账户映射的纯函数。
 *
 * 放在这里而不是 api/wallet.js：那个模块 import 了 axios（在 import 环里），
 * `node --test` 直接 import 不进来。api/wallet.js 原样再导出，页面的
 * import 路径保持不变。sessionStorage 的读写留在 api/wallet.js（浏览器能力，
 * 不属于纯映射）。
 */

export const mapBankCard = (item = {}) => ({
  id: item.id,
  bankCode: item.bankCode ?? '',
  bankName: item.bankName ?? item.bankCode ?? '',
  fullRecipientName: item.fullRecipientName ?? '',
  bankAccountNumber: item.bankAccountNumber ?? '',
  // 账号类型来自该行银行配置（后端 ListByPlayer join bank_code_config，00066）；
  // 提现页的账号过滤要先知道它是纯数字还是邮件/UUID 键。
  accountType: item.accountType ?? 'digits',
})

export const mapPlayerWalletList = (data = {}) => ({
  bankCard: (data.bankCard ?? []).map(mapBankCard),
})

export const formatBankCardLabel = (card) => {
  if (!card) return ''
  const num = String(card.bankAccountNumber || '')
  const masked = num.length > 4 ? `****${num.slice(-4)}` : num
  const name = card.bankName || card.bankCode || ''
  return name ? `${name} (${masked})` : masked
}

/**
 * 在本人当前有效绑卡里找回 sessionStorage 里记住的选择。
 *
 * 保存的那一份不能直接当收款账户用：换号登录/注册后 sessionStorage 不会跟
 * token 一起清，里面可能是上一个会员的卡。这里只按 id / 卡号在 bound 里匹配，
 * 匹配不到就返回 null，由调用方决定回落到本人第一张还是要求重新选择。
 *
 * @param {Array<object>} bound 服务端返回的本人当前有效绑卡
 * @param {object|null} stored sessionStorage 里的选择
 * @returns {object|null} 匹配到的本人卡，或 null
 */
export const matchWithdrawWallet = (bound = [], stored = null) => {
  if (!stored || !Array.isArray(bound)) return null
  return (
    bound.find(
      (card) =>
        (stored.id != null && card.id === stored.id) ||
        (stored.bankAccountNumber && card.bankAccountNumber === stored.bankAccountNumber),
    ) || null
  )
}

export const mapBankOption = (item = {}) => ({
  bankCode: item.bankCode ?? '',
  bankName: item.bankName ?? item.bankCode ?? '',
  accountType: item.accountType ?? 'digits',
})

/**
 * 银行卡收款账户的类型值（`api/wallet.js` 的 `WALLET_TYPE.BANK`）。
 *
 * 这里不 import 那个常量：`api/wallet.js` 反过来 import 本模块（re-export
 * 映射函数），再引回去会成环。两边同值由 `wallet.test.js` 钉住 —— 与
 * java01-vue 的 `buildBankWalletPayload`（读 `WALLET_TYPE.BANK`）行为一致。
 */
const WALLET_TYPE_BANK = 1

export const buildBankWalletPayload = (form = {}) => ({
  walletType: WALLET_TYPE_BANK,
  bankName: form.bankName,
  bankCode: form.bankCode,
  fullRecipientName: form.fullRecipientName,
  bankAccountNumber: form.bankAccountNumber,
})
