import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { showToast } from 'vant'
import { useAppStore } from '@/stores/app'
import { clearWithdrawWallet } from '@/api/wallet.js'
import { clearCache } from '@/utils/axios'
import { resetPromoIncome } from '@/composables/usePromoIncome'

/** 登出确认弹窗的显隐（弹窗组件挂全局，与 java01-vue 同做法）。 */
export const logoutDialogVisible = ref(false)

/**
 * 登出：纯前端清理（后端 /playerLogout 不在接口清单内，本期不调用）。
 *
 * 清理清单（规划书 9-F1）：
 * - token；
 * - sessionStorage 的提现选中账户（withdraw_selected_wallet）；
 * - 站点内容缓存（clearCache：产品/规则/客服那五个 1 分钟缓存）；
 * - 会员维度的推广收益（resetPromoIncome，作废旧账号在途回包）；
 * - store 的玩家信息与在途回包（resetPlayerInfo 推进请求序号）。
 *
 * `/login` 是顶层路由，登出后 Layout 连同 keep-alive 一起卸载 —— 换号登录
 * 拿到的是全新挂载的页面。**invcode 不清**（推广凭证，不是会话）。
 */
export function useLogout() {
  const router = useRouter()
  const { t } = useI18n()
  const appStore = useAppStore()

  const logout = () => {
    localStorage.removeItem('token')
    clearWithdrawWallet()
    clearCache()
    resetPromoIncome()
    appStore.resetPlayerInfo()
    router.replace('/login')
  }

  const confirmLogout = () => {
    logoutDialogVisible.value = true
  }

  const cancelLogout = () => {
    logoutDialogVisible.value = false
  }

  const confirmAndLogout = () => {
    logoutDialogVisible.value = false
    logout()
    showToast(t('common.logoutSuccess'))
  }

  return { confirmLogout, cancelLogout, confirmAndLogout, logout }
}
