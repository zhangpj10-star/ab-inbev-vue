import { get, post } from '@/utils/axios'

// 纯映射放 @/utils/wallet（零依赖，node --test 可跑）。
export {
  mapBankCard,
  mapPlayerWalletList,
  formatBankCardLabel,
  matchWithdrawWallet,
  mapBankOption,
  buildBankWalletPayload,
} from '@/utils/wallet'

export const WITHDRAW_WALLET_KEY = 'withdraw_selected_wallet'

export const WALLET_TYPE = {
  BANK: 1,
  BGCASH: 2,
  USDT: 3,
  UPI: 4,
}

export const isApiSuccess = (res) => Number(res?.code) === 200
export const getApiData = (res, fallback = null) => (isApiSuccess(res) ? res.data : fallback)

/**
 * 记住提现页选中的收款账户（切到绑卡页再回来要选回它）。
 *
 * 它是会话内状态，不是长期配置：登录、注册、登出、401 都要清（见 useLogin /
 * useRegister / useLogout / utils/axios）。sessionStorage 不跟 token 一起清，
 * 换号后留着会把上一个会员的卡带进提现。
 *
 * @param {object} wallet 选中的收款账户
 * @returns {void}
 */
export const saveWithdrawWallet = (wallet) => {
  if (!wallet) return
  try {
    sessionStorage.setItem(WITHDRAW_WALLET_KEY, JSON.stringify(wallet))
  } catch {
    // 无痕模式或存储被禁用：不记忆选择，本次提现不受影响。
  }
}

/** 清掉选中记忆（登录、注册、登出与 401 时调用）。 */
export const clearWithdrawWallet = () => {
  try {
    sessionStorage.removeItem(WITHDRAW_WALLET_KEY)
  } catch {
    // 同上：清不掉也不能阻断登录/登出。
  }
}

/** 读回选中的收款账户；没有或坏了都返回 null。 */
export const getWithdrawWallet = () => {
  try {
    const raw = sessionStorage.getItem(WITHDRAW_WALLET_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export const queryPlayerWalletList = () => get('/app/queryPlayerWalletList')

export const getBankCodeList = () => get('/app/getBankCodeList')

export const addPlayerWallet = (data) => post('/app/addPlayerWallet', data)
