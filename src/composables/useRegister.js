import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { showToast } from 'vant'
import { formatDialCode, getTenantConfig, normalizeDialCode } from '@/utils/tenant'
import { isApiSuccess, playerRegister } from '@/api/mine.js'
import { clearWithdrawWallet } from '@/api/wallet.js'
import { useAppStore } from '@/stores/app'
import { inviteCodeRule } from '@/theme/siteConfig'
import { pickInviteCode, sanitizeInviteCode } from '@/theme/siteConfigRules'

/**
 * 注册页逻辑。
 *
 * **邀请码必填**（规划书 §4.4.2 + 开放问题 4，业务已拍板）：后端 player.Register
 * 本身接受空邀请码（`if code != ""` 才挂推广树），所以空值由这里在提交前拦掉——
 * 与 java01-vue 现版本一致，后端无需改动。
 *
 * 邀请码规则（位数/字符集/大小写）来自站点配置，`maxlength` 用 `rule.length`；
 * 路径参数 / `?c=` / localStorage 的值必须过 `acceptInviteCode`（只接受完全一致
 * 且长度合法的码，脏值原样填进去会员看到的是一个「已经填好、却提交不了」的输入框）。
 */
export function useRegister() {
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
  const password1 = ref('')
  const invitation = ref('')
  const invitationReadonly = ref(false)
  // 邀请码规则由站点下发（位数、字符集、大小写），不再写死。
  // 以前后端固定 6 位、这里的输入框也固定 maxlength="6"，改一边另一边就断。
  const inviteRule = inviteCodeRule()
  const submitting = ref(false)

  const onMobileInput = (event) => {
    const value = String(event.target.value || '')
      .replace(/\D/g, '')
      .slice(0, 11)
    moblie.value = value
  }

  // 链接带进来的码也要按规则清一遍：`/c/<code>/reg` 的路径参数和 `?c=` 都是
  // 外部输入。
  const onInvitationInput = (event) => {
    invitation.value = sanitizeInviteCode(event.target.value, inviteRule)
  }

  const initInvitation = () => {
    // 每次重新初始化都先回到“空、可编辑”，下面按来源逐个尝试。
    invitation.value = ''
    invitationReadonly.value = false

    // 路径参数优先：/c/2DARM4/reg 是新的默认邀请链接；老的 /reg?c=2DARM4 继续可用。
    const pathCode = route.params.code ? String(route.params.code) : ''
    const queryCode = route.query.c ? String(route.query.c) : ''
    const invcode = localStorage.getItem('invcode') || ''
    // 前一个来源被清洗/截断/太短时继续试下一个，不会用残码覆盖有效码。
    const code = pickInviteCode([pathCode, queryCode, invcode], inviteRule)
    if (!code) return

    invitation.value = code
    invitationReadonly.value = true
    // localStorage 只存完全一致的有效码，避免下一次进来又把脏值填回只读框。
    if (localStorage.getItem('invcode') !== code) {
      localStorage.setItem('invcode', code)
    }
  }

  // 只监听会改变邀请码来源的参数：登录/注册共用一个 AuthView 实例，
  // /login ↔ /reg 切换不需要重置；监听 authMode 反而会把会员手输的码冲掉。
  watch([() => route.params.code, () => route.query.c], initInvitation)

  const handleRegister = async () => {
    if (!moblie.value || !password.value || !password1.value) {
      showToast(t('login.reg.requiredFields'))
      return
    }
    // 两次密码必须比对：手滑打错确认密码，账号照建，会员随后用自己以为的那个
    // 密码登不进去，而手机号已经被占住、注册不了第二次。
    if (password.value !== password1.value) {
      showToast(t('login.reg.passwordMismatch'))
      return
    }
    // 邀请码必填：后端接受空串（空串不挂推广树），空值只能在这里挡。
    if (!String(invitation.value || '').trim()) {
      showToast(t('login.reg.invitationRequired'))
      return
    }

    submitting.value = true
    try {
      const res = await playerRegister({
        areaCode: moblieQu.value,
        phoneNumber: moblie.value,
        password: password.value,
        inviteCode: invitation.value,
      })

      if (isApiSuccess(res)) {
        localStorage.setItem('moblie', moblie.value)
        localStorage.setItem('moblie_qu', moblieQu.value)
        // 新账号可能注册在同一台手机上：上一个账号选中的提现卡不能留给它，
        // 否则提现快照会写成别人的收款账户。
        clearWithdrawWallet()
        if (res.data?.token) localStorage.setItem('token', res.data.token)
        await appStore.loadPlayerInfo({ force: true })
        showToast(res.msg || t('login.reg.registerSuccess'))
        // M2 起跳首页；当前首页未落地会经兜底路由回登录页（登出重登后可见）。
        router.replace('/home')
      }
    } finally {
      submitting.value = false
    }
  }

  const goLogin = () => {
    router.push('/login')
  }

  onMounted(initInvitation)

  return {
    moblieQu,
    dialCodeLabel,
    moblie,
    password,
    password1,
    invitation,
    inviteRule,
    onInvitationInput,
    invitationReadonly,
    submitting,
    onMobileInput,
    handleRegister,
    goLogin,
  }
}
