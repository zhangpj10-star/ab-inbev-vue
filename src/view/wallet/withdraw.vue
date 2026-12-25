<template>
  <div class="withdraw">
    <div class="withdraw__nav">
      <WwBackButton :label="t('common.back')" fallback="/home" />
    </div>

    <WwSectionHead
      :kicker="t('wallet.withdraw.kicker')"
      :title="t('wallet.withdraw.title')"
      :accent="t('wallet.withdraw.accent')"
      :sub="t('wallet.withdraw.sub')"
    >
      <template #aside>
        <!-- TODO-ASSET: 钱包+出款箭头 3D 图标（自制 SVG 占位，待替换为渲染图，见 doc/assets-pending.md） -->
        <img class="withdraw__head-icon" :src="assets.head" alt="" aria-hidden="true" />
      </template>
    </WwSectionHead>

    <!-- 静态规则提示条：能不能提由后端拦（缺条件时业务码 + toast） -->
    <div class="withdraw__warning">
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="m12 4 8 4.5v3.2c0 4.3-3.2 7.4-8 8.3-4.8-.9-8-4-8-8.3V8.5L12 4Z"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linejoin="round"
        />
        <path
          d="m9 11.6 2.2 2.2L15.4 9.6"
          stroke="currentColor"
          stroke-width="1.7"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <span>{{ t('wallet.withdraw.warning') }}</span>
    </div>

    <WwEmpty
      v-if="!loadingConfig && !types.length"
      tone="teal"
      :text="t('wallet.withdraw.empty')"
      :action-text="t('common.support')"
      @action="router.push('/concierge')"
    />

    <template v-else>
      <!-- 可提金额（后端没有独立的可提余额字段，直接用余额） -->
      <WwCard class="withdraw__available" radius="xl">
        <div class="withdraw__available-label">{{ t('wallet.withdraw.availableLabel') }}</div>
        <div class="withdraw__available-amount">
          <span class="withdraw__available-currency">{{ currencySymbol }}</span>
          {{ balance }}
        </div>
        <WwChip v-if="activeType" size="sm" class="withdraw__fee-chip">
          {{ t('wallet.withdraw.feeChip', { rate: rateLabel }) }}
        </WwChip>
      </WwCard>

      <!-- 收款账户：未绑 → 虚线新增卡；已绑 → 选中行 + 切换 -->
      <button
        v-if="!selectedWallet"
        type="button"
        class="withdraw__payout withdraw__payout--empty"
        @click="router.push('/bank-card')"
      >
        <span class="withdraw__payout-plus" aria-hidden="true">+</span>
        <span class="withdraw__payout-main">
          <span class="withdraw__payout-title">{{ t('wallet.withdraw.addPayout') }}</span>
          <span class="withdraw__payout-sub">{{ t('wallet.withdraw.addPayoutSub') }}</span>
        </span>
        <svg class="withdraw__payout-arrow" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="m9.5 6 6 6-6 6"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>

      <button
        v-else
        type="button"
        class="withdraw__payout"
        @click="router.push({ path: '/bank-card', query: { select: '1' } })"
      >
        <!-- TODO-ASSET: 银行卡 3D 图标（自制 SVG 占位，待替换为渲染图，见 doc/assets-pending.md） -->
        <img class="withdraw__payout-icon" :src="assets.card" alt="" aria-hidden="true" />
        <span class="withdraw__payout-main">
          <span class="withdraw__payout-title">{{ selectedWallet.bankName }}</span>
          <span class="withdraw__payout-sub">{{ formatBankCardLabel(selectedWallet) }}</span>
        </span>
        <span class="withdraw__payout-change">{{ t('wallet.withdraw.changePayout') }}</span>
      </button>

      <!-- 金额卡：输入的是毛额意向；提交的 withdrawAmount 是净额 -->
      <WwCard class="withdraw__amount-card" radius="xl">
        <div class="withdraw__amount-head">
          <span class="withdraw__label">{{ t('wallet.withdraw.amountLabel') }}</span>
          <WwChip v-if="rangeChip" size="sm">{{ rangeChip }}</WwChip>
        </div>

        <div class="withdraw__input-row">
          <span class="withdraw__currency">{{ currencySymbol }}</span>
          <input
            class="withdraw__input"
            inputmode="decimal"
            autocomplete="off"
            placeholder="0"
            :value="amount"
            :aria-label="t('wallet.withdraw.amountLabel')"
            @input="onAmountInput"
          />
          <button type="button" class="withdraw__all" @click="fillAll">
            {{ t('wallet.withdraw.all') }}
          </button>
        </div>

        <div class="withdraw__divider"></div>

        <div v-if="quickAmounts.length" class="withdraw__quick">
          <button
            v-for="preset in quickAmounts"
            :key="preset"
            type="button"
            class="withdraw__pill"
            @click="amount = String(preset)"
          >
            {{ formatMoney(preset) }}
          </button>
        </div>
      </WwCard>

      <!-- 条件清单：只显示可判定项（后端也会拦 Active plan / 进行中的单） -->
      <div class="withdraw__conditions">
        <div class="withdraw__conditions-title">{{ t('wallet.withdraw.readyTitle') }}</div>
        <div class="withdraw__chips">
          <WwChip :tone="selectedWallet ? 'success' : 'warning'" size="md">
            <svg v-if="selectedWallet" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="m6 12.5 4 4L18 8"
                stroke="currentColor"
                stroke-width="2.2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            <svg v-else viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="m7 7 10 10M17 7 7 17"
                stroke="currentColor"
                stroke-width="2.2"
                stroke-linecap="round"
              />
            </svg>
            {{ t('wallet.withdraw.conditionPayout') }}
          </WwChip>
          <WwChip tone="success" size="md">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="m6 12.5 4 4L18 8"
                stroke="currentColor"
                stroke-width="2.2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            {{ t('wallet.withdraw.conditionHours') }}
          </WwChip>
        </div>
      </div>

      <!-- Cash-out rules：min / 费率随所选类型变，其余静态 -->
      <WwCard class="withdraw__rules" radius="xl">
        <button type="button" class="withdraw__rules-head" @click="rulesOpen = !rulesOpen">
          <span class="withdraw__rules-badge" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path
                d="m12 3 7.5 3.4v5c0 4.6-3.1 8-7.5 9.6-4.4-1.6-7.5-5-7.5-9.6v-5L12 3Z"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linejoin="round"
              />
              <path
                d="m9 11.6 2.2 2.2 4.2-4.2"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </span>
          <span class="withdraw__rules-title">{{ t('wallet.withdraw.rulesTitle') }}</span>
          <span class="withdraw__rules-toggle">
            {{ rulesOpen ? t('common.showLess') : t('common.showMore') }}
            <svg
              class="withdraw__rules-chevron"
              :class="{ 'withdraw__rules-chevron--open': rulesOpen }"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="m8 10 4 4 4-4"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </span>
        </button>

        <div v-show="rulesOpen" class="withdraw__rules-body">
          <p v-if="minimumAmount > 0">
            {{ t('wallet.withdraw.rulesMin', { amount: formatMoney(minimumAmount) }) }}
          </p>
          <p>{{ t('wallet.withdraw.rulesAvailability') }}</p>
          <p>{{ t('wallet.withdraw.rulesFrequency') }}</p>
          <p>{{ t('wallet.withdraw.rulesFee', { rate: rateLabel }) }}</p>
          <p>{{ t('wallet.withdraw.rulesEligibility') }}</p>
        </div>
      </WwCard>
    </template>

    <!-- 底部粘性条：显示净额与手续费（公式与提交、服务端三方一致） -->
    <div class="withdraw__bar">
      <div class="withdraw__bar-label">
        <span>{{ t('wallet.withdraw.payLabel') }}</span>
        <em>{{ formatMoney(net.toFixed(2)) }}</em>
        <span v-if="fee > 0" class="withdraw__bar-fee">
          {{ t('wallet.withdraw.feeLine', { amount: formatMoney(fee.toFixed(2)) }) }}
        </span>
      </div>
      <WwPillButton
        class="withdraw__bar-btn"
        :block="false"
        :disabled="!canSubmit"
        :loading="submitting || placing"
        @click="submit"
      >
        {{ t('wallet.withdraw.submit') }}
      </WwPillButton>
    </div>

    <!-- 支付密码弹层：仅 hasPayPassword 的账号要求（§9-C5） -->
    <PaymentPinPopup
      v-model:show="showPin"
      v-model:pin="payPassword"
      :title="t('wallet.pin.title')"
      :desc="t('wallet.pin.desc')"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { showToast } from 'vant'
import WwBackButton from '@/components/base/WwBackButton.vue'
import WwSectionHead from '@/components/base/WwSectionHead.vue'
import WwCard from '@/components/base/WwCard.vue'
import WwChip from '@/components/base/WwChip.vue'
import WwEmpty from '@/components/base/WwEmpty.vue'
import WwPillButton from '@/components/base/WwPillButton.vue'
import PaymentPinPopup from '@/components/wallet/PaymentPinPopup.vue'
import { assetUrl } from '@/utils/asset'
import { sanitizeAmountInput } from '@/utils/amount'
import { formatMoney, getTenantConfig } from '@/utils/tenant'
import { filterWithdrawQuickAmounts } from '@/constants/withdraw'
import { bankAccountRule } from '@/theme/siteConfig'
import {
  bankAccountRuleForKind,
  isEmailAccount,
  isPhoneAccount,
  sanitizeBankAccount,
} from '@/theme/siteConfigRules'
import { useAppStore } from '@/stores/app'
import { useSubmitGuard } from '@/composables/useSubmitGuard'
import {
  buildBankWithdrawOrderPayload,
  calcWithdrawFeeForNet,
  calcWithdrawNet,
  calcWithdrawServerTotal,
  getApiData,
  getWithdrawConfig,
  isApiSuccess,
  mapWithdrawConfig,
  withdrawOrder,
} from '@/api/withdraw'
import {
  formatBankCardLabel,
  getWithdrawWallet,
  mapPlayerWalletList,
  matchWithdrawWallet,
  queryPlayerWalletList,
  saveWithdrawWallet,
} from '@/api/wallet'

/**
 * 提现（参考站 Cash out，规划书 §4.4.12）。
 *
 * 金额口径（§4.5、§9-C7，三处必须一致）：
 * - 输入框是**毛额意向**；`net = floor(gross×(100−r)/100)`，`fee = net×r/(100−r)`；
 *   提交的 `withdrawAmount` 是**净额**（服务端还会 Truncate(0)）；
 * - min/max 按**毛额**拦（服务端拿 `net+fee` 判，前端先按毛额过滤一次）；
 * - 毛额贴着 min 时取整可能让服务端的 `net+fee` 掉到 min 之下（1021），
 *   提交前用 `calcWithdrawServerTotal` 预检并提示略加大金额，而不是等后端拒绝。
 *
 * 支付密码只在 `hasPayPassword === true` 时要求（弹 PaymentPinPopup，
 * 满 6 位自动提交）；java01-vue 里组件就绪但从未接线，本项目接上。
 */
const router = useRouter()
const { t } = useI18n()
const appStore = useAppStore()

const tenant = getTenantConfig()
const currencySymbol = tenant.currencySymbol
const walletOnly = tenant.walletOnly === true
// 收款账号的站点规则（walletOnly 用固定 10 位手机号，其余按站点配的位数）
const accountRule = bankAccountRule()

// TODO-ASSET: 图标是自制 SVG 占位，待替换为渲染图（清单见 doc/assets-pending.md）
const assets = {
  head: assetUrl('wallet/icon-cashout-wallet-3d.svg'),
  card: assetUrl('wallet/icon-card-3d.svg'),
}

const balance = computed(() => appStore.playerInfo.amount || '0')
const needsPayPassword = computed(() => Boolean(appStore.playerInfo?.hasPayPassword))

const loadingConfig = ref(true)
const types = ref([])
const activeType = ref(null)
const selectedWallet = ref(null)
const amount = ref('')
const rulesOpen = ref(false)
const showPin = ref(false)
const payPassword = ref('')
/** 提交动作自身的在途标记（useSubmitGuard 的 submitting 只包校验那一段）。 */
const placing = ref(false)

const rate = computed(() => activeType.value?.serviceCharge ?? 0)
/** 费率展示：整数不带小数（0% / 5%），非整数保留一位。 */
const rateLabel = computed(() =>
  Number.isInteger(rate.value) ? String(rate.value) : rate.value.toFixed(1),
)
const minimumAmount = computed(() => activeType.value?.minAmount ?? 0)
const maximumAmount = computed(() => activeType.value?.maxAmount ?? 0)
const quickAmounts = computed(() =>
  filterWithdrawQuickAmounts(minimumAmount.value, maximumAmount.value),
)

const rangeChip = computed(() => {
  const min = minimumAmount.value
  const max = maximumAmount.value
  if (min > 0 && max > min) return `${formatMoney(min)} – ${formatMoney(max)}`
  // 单边配置（max/min 为 0 = 服务端不判这一边，见 amountWithinBounds）。
  if (min > 0) return `≥ ${formatMoney(min)}`
  if (max > 0) return `≤ ${formatMoney(max)}`
  return ''
})

const amountValue = computed(() => Number(amount.value) || 0)
const net = computed(() => calcWithdrawNet(amountValue.value, rate.value))
const fee = computed(() => calcWithdrawFeeForNet(net.value, rate.value))

const amountValid = computed(() => {
  const value = amountValue.value
  if (!value) return false
  if (minimumAmount.value > 0 && value < minimumAmount.value) return false
  if (maximumAmount.value > 0 && value > maximumAmount.value) return false
  return true
})

/** 余额是否够（毛额意向不能超过余额，服务端也会按扣款判）。 */
const balanceEnough = computed(() => amountValue.value <= Number(balance.value))

/** 已绑账号是否符合站点当前的账号规则（运营收紧规则后旧卡要被拦下重绑）。 */
const walletAccountValid = computed(() => {
  const card = selectedWallet.value
  if (!card) return false
  const account = String(card.bankAccountNumber ?? '')
  if (walletOnly) return isPhoneAccount(account)
  const kind = card.accountType
  const lengthRule = bankAccountRuleForKind(accountRule, kind)
  const sanitized = sanitizeBankAccount(account, accountRule, kind)
  if (sanitized.length < lengthRule.minLength || sanitized.length > lengthRule.maxLength) {
    return false
  }
  if (kind === 'email') return isEmailAccount(account)
  return true
})

const canSubmit = computed(
  () =>
    !loadingConfig.value &&
    Boolean(activeType.value) &&
    Boolean(selectedWallet.value) &&
    amountValid.value &&
    balanceEnough.value,
)

const onAmountInput = (event) => {
  amount.value = sanitizeAmountInput(event?.target?.value)
}

/** All = 以余额为毛额算净额（§4.4.12）。 */
const fillAll = () => {
  const value = Number(balance.value)
  amount.value = Number.isFinite(value) && value > 0 ? String(value) : ''
}

/** 选中提现类型：金额重置为 min（与 java01-vue 一致）。 */
const selectType = (item) => {
  activeType.value = item
  amount.value = item.minAmount ? String(item.minAmount) : ''
}

const loadConfig = async () => {
  loadingConfig.value = true
  try {
    const res = await getWithdrawConfig()
    const data = getApiData(res, [])
    const mappedTypes = mapWithdrawConfig(Array.isArray(data) ? data : [])
    if (!mappedTypes.length) return
    types.value = mappedTypes
    selectType(mappedTypes[0])
  } catch {
    /* 拦截器已提示；空列表走空态 */
  } finally {
    loadingConfig.value = false
  }
}

/**
 * 收款账户：以服务端返回的本人当前有效绑卡为准。
 *
 * sessionStorage 的选中记忆只当作「上次选了哪张」的提示，不能直接使用：
 * 换号登录/注册后它不会跟 token 一起清，里面可能是上一个会员的卡。只在
 * bound 里按 id / 卡号匹配（重新绑卡后 id 会变，卡号更稳），匹配不到就用
 * 本人第一张；取不到列表时清空，绝不回落到缓存。
 */
const loadWallets = async () => {
  try {
    const res = await queryPlayerWalletList()
    const data = getApiData(res, {})
    const bound = mapPlayerWalletList(data).bankCard
    const match = matchWithdrawWallet(bound, getWithdrawWallet())
    selectedWallet.value = match || bound[0] || null
    if (match) saveWithdrawWallet(match)
  } catch {
    // 列表取不到时不能留着上一次的选择：那份缓存可能正是别人的卡。
    selectedWallet.value = null
  }
}

/**
 * 真正提交（净额 + 支付密码）；服务端忽略客户端手续费、按费率重算。
 *
 * @param {string} pin 支付密码；账号没配支付密码时传空串
 * @returns {Promise<boolean>} 是否成功
 */
const placeOrder = async (pin) => {
  const type = activeType.value
  const wallet = selectedWallet.value
  if (!type || !wallet || placing.value) return false
  placing.value = true
  try {
    const netAmount = calcWithdrawNet(amountValue.value, rate.value)
    const res = await withdrawOrder(
      buildBankWithdrawOrderPayload({
        type,
        wallet,
        withdrawAmount: netAmount,
        withdrawFee: calcWithdrawFeeForNet(netAmount, rate.value),
        payPassword: pin,
      }),
    )
    if (!isApiSuccess(res)) {
      // 站点规则在绑卡后收紧（1033）：拦截器已提示，这里把人送到收款账户页。
      if (Number(res?.code) === 1033) router.push('/bank-card')
      return false
    }
    // 余额就在本屏：动钱动作必须 force 刷新（§9-A7）。
    await appStore.loadPlayerInfo({ force: true })
    showToast(t('wallet.withdraw.submitted'))
    amount.value = type.minAmount ? String(type.minAmount) : ''
    return true
  } finally {
    placing.value = false
  }
}

const { submitting, submit } = useSubmitGuard(async () => {
  if (!activeType.value) return
  const value = amountValue.value
  if (!value) {
    showToast(t('wallet.withdraw.amountRequired'))
    return
  }
  if (minimumAmount.value > 0 && value < minimumAmount.value) {
    showToast(t('wallet.withdraw.minToast', { amount: formatMoney(minimumAmount.value) }))
    return
  }
  if (maximumAmount.value > 0 && value > maximumAmount.value) {
    showToast(t('wallet.withdraw.maxToast', { amount: formatMoney(maximumAmount.value) }))
    return
  }
  if (!balanceEnough.value) {
    showToast(t('wallet.withdraw.balanceToast'))
    return
  }
  if (!selectedWallet.value) {
    showToast(t('wallet.withdraw.walletRequired'))
    return
  }
  if (!walletAccountValid.value) {
    showToast(t('wallet.withdraw.accountInvalid'))
    router.push('/bank-card')
    return
  }
  // 服务端按 net+fee（毛额）判 min——贴 min 且费率非 0 时取整会掉档（§9-C7）。
  if (minimumAmount.value > 0) {
    const serverTotal = calcWithdrawServerTotal(value, rate.value)
    if (serverTotal < minimumAmount.value) {
      showToast(t('wallet.withdraw.minEdgeToast'))
      return
    }
  }
  if (needsPayPassword.value) {
    payPassword.value = ''
    showPin.value = true
    return
  }
  const ok = await placeOrder('')
  if (ok) router.push('/withdraw-history')
})

// 支付密码满 6 位自动提交；成功就关弹层并跳记录页，失败清空让会员重输。
watch(payPassword, async (value) => {
  if (!showPin.value || String(value).length !== 6) return
  const ok = await placeOrder(value)
  payPassword.value = ''
  if (ok) {
    showPin.value = false
    router.push('/withdraw-history')
  }
})

onMounted(() => {
  loadConfig()
  loadWallets()
})
</script>

<style scoped lang="scss">
.withdraw {
  min-height: 100vh;
  padding: 0 var(--page-pad) calc(120px + env(safe-area-inset-bottom, 0px));
}

.withdraw__nav {
  padding: 16px 0 8px;
}

.withdraw__head-icon {
  width: 68px;
  height: 68px;
  object-fit: contain;
}

/* ---- 提示条 ---- */
.withdraw__warning {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 16px;
  padding: 14px 16px;
  border-radius: var(--radius-lg);
  background: var(--floor-2-tint);

  svg {
    flex: none;
    width: 22px;
    height: 22px;
    color: var(--floor-2-ink);
  }

  span {
    font-size: 14px;
    font-weight: 600;
    color: var(--floor-2-ink);
  }
}

/* ---- 可提金额卡 ---- */
.withdraw__available {
  margin-top: 14px;
}

.withdraw__available-label {
  @include mono-label;

  color: var(--color-text-muted);
}

.withdraw__available-amount {
  margin-top: 10px;
  font-size: 42px;
  font-weight: 700;
  line-height: 1.15;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  color: var(--color-text);
}

.withdraw__available-currency {
  font-size: 24px;
  font-weight: 600;
  color: var(--color-text-muted);
}

.withdraw__fee-chip {
  margin-top: 14px;
}

/* ---- 收款账户 ---- */
.withdraw__payout {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  margin-top: 14px;
  padding: 16px;
  border-radius: var(--radius-lg);
  background: var(--color-card-bg);
  border: 1px solid var(--titanium-edge);
  box-shadow: var(--titanium-shadow);
  text-align: left;
}

.withdraw__payout--empty {
  border: 1.5px dashed var(--ink-200);
  box-shadow: none;
}

.withdraw__payout-plus {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: var(--radius-sm);
  background: var(--color-accent-surface);
  color: var(--color-accent);
  font-size: 24px;
  font-weight: 500;
}

.withdraw__payout-icon {
  flex: none;
  width: 46px;
  height: 46px;
  object-fit: contain;
}

.withdraw__payout-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.withdraw__payout-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text);

  @include ellipsis;
}

.withdraw__payout-sub {
  font-size: 13px;
  color: var(--color-text-muted);

  @include ellipsis;
}

.withdraw__payout-change {
  flex: none;
  font-size: 13px;
  font-weight: 600;
  color: var(--color-accent);
}

.withdraw__payout-arrow {
  flex: none;
  width: 20px;
  height: 20px;
  color: var(--color-chevron);
}

/* ---- 金额卡 ---- */
.withdraw__amount-card {
  margin-top: 14px;
}

.withdraw__amount-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.withdraw__label {
  @include mono-label;

  color: var(--color-text-muted);
}

.withdraw__input-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 14px;
}

.withdraw__currency {
  font-size: 26px;
  font-weight: 600;
  color: var(--color-text-muted);
}

.withdraw__input {
  flex: 1;
  min-width: 0;
  padding: 0;
  border: 0;
  background: transparent;
  font-family: var(--font-sans);
  font-size: 40px;
  font-weight: 600;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  color: var(--color-text);

  &::placeholder {
    color: var(--ink-200);
  }
}

.withdraw__all {
  flex: none;
  height: 44px;
  padding: 0 18px;
  border-radius: var(--radius-full);
  background: var(--ink-50);
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text);
}

.withdraw__divider {
  height: 1px;
  margin: 16px 0;
  background: var(--color-divider);
}

.withdraw__quick {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.withdraw__pill {
  width: calc((100% - 20px) / 3);
  height: 44px;
  border-radius: var(--radius-full);
  background: var(--ink-50);
  font-size: 14px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--color-text);
  transition: background var(--duration-instant) var(--ease-standard);

  &:active {
    background: var(--ink-100);
  }
}

/* ---- 条件清单 ---- */
.withdraw__conditions {
  margin-top: 22px;
}

.withdraw__conditions-title {
  font-size: 17px;
  font-weight: 700;
  color: var(--color-text);
}

.withdraw__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 12px;

  svg {
    width: 16px;
    height: 16px;
  }
}

/* ---- 规则卡 ---- */
.withdraw__rules {
  margin-top: 16px;
}

.withdraw__rules-head {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
}

.withdraw__rules-badge {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: var(--radius-sm);
  background: var(--floor-4-tint);
  color: var(--color-text);

  svg {
    width: 20px;
    height: 20px;
  }
}

.withdraw__rules-title {
  flex: 1;
  text-align: left;
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text);
}

.withdraw__rules-toggle {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: var(--color-text-muted);
}

.withdraw__rules-chevron {
  width: 16px;
  height: 16px;
  transition: transform var(--duration-fast) var(--ease-standard);
}

.withdraw__rules-chevron--open {
  transform: rotate(180deg);
}

.withdraw__rules-body {
  margin-top: 14px;

  p {
    font-size: 13px;
    line-height: 1.6;
    color: var(--color-text-muted);

    & + p {
      margin-top: 8px;
    }
  }
}

/* ---- 底部粘性条 ---- */
.withdraw__bar {
  position: fixed;
  left: max(0px, calc((100vw - var(--content-max)) / 2));
  right: max(0px, calc((100vw - var(--content-max)) / 2));
  bottom: 0;
  z-index: 90;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 12px var(--page-pad) calc(12px + env(safe-area-inset-bottom, 0px));
  background: var(--color-card-bg);
  border-top: 1px solid var(--titanium-edge);
}

.withdraw__bar-label {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;

  span {
    font-size: 12px;
    color: var(--color-text-muted);
  }

  em {
    font-style: normal;
    font-size: 18px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: var(--color-text);
  }
}

.withdraw__bar-fee {
  font-size: 11px !important;
}

.withdraw__bar-btn {
  flex: none;
  min-width: 168px;
}
</style>
