import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { showToast } from 'vant'
import { formatDialCode, getTenantConfig, normalizeDialCode } from '@/utils/tenant'
import { isApiSuccess, playerLogin } from '@/api/mine.js'
import { clearWithdrawWallet } from '@/api/wallet.js'
import { useAppStore } from '@/stores/app'

/**
 * 登录页逻辑：记住密码（沿用 java01-vue 的 localStorage 键名与行为）、
 * 提交、成功后写 token 并刷新玩家信息。
 *
 * Remember me 是明文存 localStorage（继承 java01-vue 现状，安全评审挂账）；
 * 键名保持 moblie / password / moblie_qu / moblie_qu_n / rememberpassword，
 * 与旧设备迁移口径一致。
 */
export function useLogin() {
  const route = useRoute()
  const router = useRouter()
  const { t } = useI18n()
  const appStore = useAppStore()
  const tenant = getTenantConfig()
  const tenantDialCode = normalizeDialCode(tenant.dialCode)

  const moblieQu = ref(tenantDialCode)
  const dialCodeLabel = computed(() => formatDialCode(moblieQu.value))
  const moblie = ref('')
  const password = ref('')
  const rememberPassword = ref(false)
  const submitting = ref(false)

  const restoreRemembered = () => {
    if (localStorage.getItem('rememberpassword') !== '1') return
    rememberPassword.value = true
    moblie.value = localStorage.getItem('moblie') || ''
    password.value = localStorage.getItem('password') || ''
    moblieQu.value = tenantDialCode
  }

  const persistRemembered = () => {
    localStorage.setItem('rememberpassword', rememberPassword.value ? '1' : '0')
    if (!rememberPassword.value) return
    localStorage.setItem('moblie', moblie.value)
    localStorage.setItem('password', password.value)
    localStorage.setItem('moblie_qu', moblieQu.value)
    localStorage.setItem('moblie_qu_n', dialCodeLabel.value)
  }

  watch(rememberPassword, (checked) => {
    localStorage.setItem('rememberpassword', checked ? '1' : '0')
  })

  /**
   * 手机号输入：只留数字并限 11 位（与 java01-vue 同口径，区号不在输入里）。
   *
   * @param {Event} event 输入事件
   * @returns {void}
   */
  const onMobileInput = (event) => {
    const value = String(event.target.value || '')
      .replace(/\D/g, '')
      .slice(0, 11)
    moblie.value = value
  }

  const handleLogin = async () => {
    if (!moblie.value || !password.value) {
      showToast(t('login.login.requiredFields'))
      return
    }

    submitting.value = true
    try {
      const res = await playerLogin({
        areaCode: moblieQu.value,
        phoneNumber: moblie.value,
        password: password.value,
      })

      if (isApiSuccess(res)) {
        persistRemembered()
        localStorage.setItem('lastLoginMode', 'phone')
        // 换号登录时 sessionStorage 不会跟 token 一起清：上一个账号选中的提现卡
        // 留着，下一个账号进来就会被当成自己的收款账户，必须在这里收掉。
        clearWithdrawWallet()
        if (res.data?.token) localStorage.setItem('token', res.data.token)
        await appStore.loadPlayerInfo({ force: true })
        // 登录成功后回原页（守卫带过来的 ?redirect=）；没有就去首页。
        router.replace(String(route.query.redirect || '/home'))
      }
    } finally {
      submitting.value = false
    }
  }

  const goRegister = () => {
    router.push('/reg')
  }

  const goForgotPassword = () => {
    router.push('/forgot-password')
  }

  onMounted(() => {
    localStorage.setItem('lastLoginMode', 'phone')
    restoreRemembered()
  })

  return {
    moblieQu,
    dialCodeLabel,
    moblie,
    password,
    rememberPassword,
    submitting,
    onMobileInput,
    handleLogin,
    goRegister,
    goForgotPassword,
  }
}
