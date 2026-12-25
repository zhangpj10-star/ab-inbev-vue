<template>
  <div class="recharge">
    <RefPageHeader
      :title="`${t('wallet.recharge.title')} ${t('wallet.recharge.accent')}`"
      :label="t('common.back')"
      fallback="/home"
    />

    <!-- Balance card (reference style) -->
    <section class="recharge__balance-card">
      <span>{{ t('wallet.recharge.available') }}</span>
      <strong>{{ formatMoney(balance) }}</strong>
    </section>

    <!-- 空通道：给空态 + 客服入口，不留白页 -->
    <WwEmpty
      v-if="!loadingConfig && !types.length"
      tone="orange"
      :text="t('wallet.recharge.empty')"
      :action-text="t('common.support')"
      @action="router.push('/concierge')"
    />

    <template v-else>
      <!-- 金额卡 -->
      <WwCard class="recharge__amount-card" radius="xl">
        <div class="recharge__amount-head">
          <span class="recharge__label">{{ t('wallet.recharge.amountLabel') }}</span>
          <WwChip v-if="rangeChip" size="sm">{{ rangeChip }}</WwChip>
        </div>

        <div v-if="quickAmounts.length" class="recharge__quick">
          <button
            v-for="preset in quickAmounts"
            :key="preset"
            type="button"
            class="recharge__quick-item"
            :class="{ 'recharge__quick-item--active': String(preset) === amount }"
            @click="amount = String(preset)"
          >
            {{ formatMoney(preset) }}
          </button>
        </div>

        <div class="recharge__input-row">
          <span class="recharge__currency">{{ currencySymbol }}</span>
          <input
            class="recharge__input"
            inputmode="decimal"
            autocomplete="off"
            placeholder="0"
            :value="amount"
            :aria-label="t('wallet.recharge.amountLabel')"
            @input="onAmountInput"
          />
        </div>
      </WwCard>

      <!-- Pay with：支付方式；多通道时额外显示通道选择 -->
      <div v-if="types.length" class="recharge__types">
        <button
          v-for="type in types"
          :key="type.typeId"
          type="button"
          class="recharge__type"
          :class="{ 'recharge__type--active': activeType && activeType.typeId === type.typeId }"
          @click="selectType(type)"
        >
          {{ type.typeName }}
        </button>
      </div>

      <div v-if="channels.length > 1" class="recharge__lines">
        <div class="recharge__line-label">{{ t('wallet.recharge.paymentLine') }}</div>
        <button
          v-for="channel in channels"
          :key="channel.channelId"
          type="button"
          class="recharge__line"
          :class="{
            'recharge__line--active':
              activeChannel && activeChannel.channelId === channel.channelId,
          }"
          @click="selectChannel(channel)"
        >
          <!-- TODO-ASSET: 通道图标（自制 SVG 占位，待替换为渲染图，见 doc/assets-pending.md） -->
          <img class="recharge__line-icon" :src="assets.line" alt="" aria-hidden="true" />
          <span class="recharge__line-name">{{ channel.channelName }}</span>
          <span class="recharge__radio" aria-hidden="true">
            <svg
              v-if="activeChannel && activeChannel.channelId === channel.channelId"
              viewBox="0 0 24 24"
              fill="none"
            >
              <path
                d="m6 12.5 4 4L18 8"
                stroke="currentColor"
                stroke-width="2.4"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </span>
        </button>
      </div>

      <div class="recharge__submit">
        <div class="recharge__submit-label">
          <span>{{ t('wallet.recharge.payLabel') }}</span>
          <em>{{ formatMoney(payAmountPreview) }}</em>
        </div>
        <WwPillButton block :disabled="!canSubmit" :loading="submitting" @click="submit">
          {{ t('wallet.recharge.submit') }}
        </WwPillButton>
      </div>

      <!-- Before you top up：折叠规则卡（min 随所选通道变，其余静态） -->
      <WwCard class="recharge__rules" radius="xl">
        <button type="button" class="recharge__rules-head" @click="rulesOpen = !rulesOpen">
          <span class="recharge__rules-badge" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="8.5" stroke="currentColor" stroke-width="1.8" />
              <path
                d="M12 11v5.2M12 7.8v.2"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
              />
            </svg>
          </span>
          <span class="recharge__rules-title">{{ t('wallet.recharge.rulesTitle') }}</span>
          <span class="recharge__rules-toggle">
            {{ rulesOpen ? t('common.showLess') : t('common.showMore') }}
            <svg
              class="recharge__rules-chevron"
              :class="{ 'recharge__rules-chevron--open': rulesOpen }"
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

        <div v-show="rulesOpen" class="recharge__rules-body">
          <p class="recharge__rules-heading">{{ t('wallet.recharge.rulesHeading') }}</p>
          <p v-if="minimumAmount > 0">
            {{ t('wallet.recharge.rulesMin', { amount: formatMoney(minimumAmount) }) }}
          </p>
          <p>{{ t('wallet.recharge.rulesAvailability') }}</p>
          <p>{{ t('wallet.recharge.rulesSupport') }}</p>
        </div>
      </WwCard>
    </template>
  </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { showToast } from 'vant'
import RefPageHeader from '@/components/base/RefPageHeader.vue'
import WwCard from '@/components/base/WwCard.vue'
import WwChip from '@/components/base/WwChip.vue'
import WwEmpty from '@/components/base/WwEmpty.vue'
import WwPillButton from '@/components/base/WwPillButton.vue'
import { assetUrl } from '@/utils/asset'
import { sanitizeAmountInput } from '@/utils/amount'
import { formatMoney, getTenantConfig } from '@/utils/tenant'
import { useAppStore } from '@/stores/app'
import { useSubmitGuard } from '@/composables/useSubmitGuard'
import {
  getApiData,
  getRechargeConfig,
  isApiSuccess,
  mapRechargeConfig,
  rechargeOrder,
} from '@/api/recharge'

/**
 * 充值（参考站 Top up，规划书 §4.4.11）。
 *
 * - 金额范围与快捷金额取**所选通道**的 `rechargeMinAmount/MaxAmount/fixedAmount`
 *   （服务端扁平数组已按 typeId 归拢成两级，见 utils/recharge.js）；
 * - 默认选中第一个支付方式与它的第一个通道；切换通道重置金额为
 *   「首档 fixedAmount 或 min」（§4.4.11）；
 * - 提交 `payAmount` 是**数字**（真实客户端形态）；有 `paymentUrl` 直接跳走，
 *   没有则提示已提交并把人引到记录页。
 *
 * 会员维度接口，无缓存；二级页每次进入重新 mount。
 */
const router = useRouter()
const { t } = useI18n()
const appStore = useAppStore()

const currencySymbol = getTenantConfig().currencySymbol

// TODO-ASSET: 图标是自制 SVG 占位，待替换为渲染图（清单见 doc/assets-pending.md）
const assets = {
  line: assetUrl('wallet/icon-line-card.svg'),
}

const balance = computed(() => appStore.playerInfo.amount || '0')

const loadingConfig = ref(true)
const types = ref([])
const activeType = ref(null)
const activeChannel = ref(null)
const amount = ref('')
const rulesOpen = ref(true)

/**
 * 跳渠道前记下的订单号：用户从渠道页返回本页（bfcache 恢复）时用它进结果页。
 * 只活在内存里——普通刷新/重进页面没有它，也就不会误判「刚付过款」。
 */
const pendingOrderNo = ref('')

/** 待确认充值单在 sessionStorage 里的键（整页重载返回时接住用）。 */
const PENDING_RECHARGE_KEY = 'fw:recharge_pending'
/** 只认 30 分钟内的待确认单号：更早的单不该再把用户弹进结果页。 */
const PENDING_RECHARGE_TTL_MS = 30 * 60 * 1000

/**
 * 读取并**消费**待确认单号（读一次就删，避免后续返回被反复弹到结果页）。
 * 超时或坏值一律当作没有。
 */
const consumePendingOrderNo = () => {
  let raw = ''
  try {
    raw = sessionStorage.getItem(PENDING_RECHARGE_KEY) || ''
    sessionStorage.removeItem(PENDING_RECHARGE_KEY)
  } catch {
    return ''
  }
  if (!raw) return ''
  try {
    const parsed = JSON.parse(raw)
    if (!Number.isFinite(Number(parsed?.at))) return ''
    if (Date.now() - Number(parsed.at) > PENDING_RECHARGE_TTL_MS) return ''
    return String(parsed.orderNo ?? '')
  } catch {
    return ''
  }
}

/**
 * 从渠道页返回时浏览器会**恢复本页**（bfcache）并派发 `pageshow`（`persisted=true`）
 * ——那一刻把落点换成结果页（`/recharge/result`）。
 */
const onPageShow = (event) => {
  if (!event.persisted) return
  const orderNo = consumePendingOrderNo() || pendingOrderNo.value
  if (!orderNo) return
  router.replace({ path: '/recharge/result', query: { orderNo } })
}

/**
 * 没有 bfcache 的浏览器/环境里，「返回」是一次**整页重载**——内存状态没了，
 * 靠导航类型 `back_forward` + sessionStorage 里的待确认单号识别「刚从中途回来」。
 *
 * @returns {boolean} 是否已经改道结果页（改道了就别再加载充值配置）
 */
const redirectBackFromChannel = () => {
  let type = ''
  try {
    type = performance.getEntriesByType?.('navigation')?.[0]?.type || ''
  } catch {
    type = ''
  }
  if (type !== 'back_forward') return false
  const orderNo = consumePendingOrderNo()
  if (!orderNo) return false
  router.replace({ path: '/recharge/result', query: { orderNo } })
  return true
}

const channels = computed(() => activeType.value?.channels ?? [])
const quickAmounts = computed(() => activeChannel.value?.fixedAmount ?? [])
const minimumAmount = computed(() => activeChannel.value?.rechargeMinAmount ?? 0)
const maximumAmount = computed(() => activeChannel.value?.rechargeMaxAmount ?? 0)

const rangeChip = computed(() => {
  const min = minimumAmount.value
  const max = maximumAmount.value
  if (min > 0 && max > min) return `${formatMoney(min)} – ${formatMoney(max)}`
  // 单边配置（max/min 为 0 = 后端不判这一边，见 amountWithinBounds）。
  if (min > 0) return `≥ ${formatMoney(min)}`
  if (max > 0) return `≤ ${formatMoney(max)}`
  return ''
})

const amountValue = computed(() => Number(amount.value) || 0)
const payAmountPreview = computed(() => (amount.value === '' ? '0' : amount.value))

const amountValid = computed(() => {
  const value = amountValue.value
  if (!value) return false
  if (minimumAmount.value > 0 && value < minimumAmount.value) return false
  if (maximumAmount.value > 0 && value > maximumAmount.value) return false
  return true
})

const canSubmit = computed(
  () => !loadingConfig.value && Boolean(activeChannel.value) && amountValid.value,
)

const onAmountInput = (event) => {
  amount.value = sanitizeAmountInput(event?.target?.value)
}

/** 选中通道：金额重置为「首档 fixedAmount 或 min」（§4.4.11）。 */
const selectChannel = (channel) => {
  activeChannel.value = channel
  const preset = channel.fixedAmount?.[0] ?? channel.rechargeMinAmount
  amount.value = preset ? String(preset) : ''
}

/** 选中支付方式：连带选中它的第一个通道（没有通道则清空）。 */
const selectType = (type) => {
  activeType.value = type
  if (type.channels?.length) {
    selectChannel(type.channels[0])
    return
  }
  activeChannel.value = null
  amount.value = ''
}

const loadConfig = async () => {
  loadingConfig.value = true
  try {
    const res = await getRechargeConfig()
    const data = getApiData(res, [])
    const { types: mappedTypes } = mapRechargeConfig(Array.isArray(data) ? data : [])
    if (!mappedTypes.length) return
    types.value = mappedTypes
    selectType(mappedTypes[0])
  } catch {
    /* 拦截器已提示；空列表走空态 */
  } finally {
    loadingConfig.value = false
  }
}

const { submitting, submit } = useSubmitGuard(async () => {
  const channel = activeChannel.value
  if (!channel) return
  const value = amountValue.value
  if (!value) {
    showToast(t('wallet.recharge.amountRequired'))
    return
  }
  if (minimumAmount.value > 0 && value < minimumAmount.value) {
    showToast(t('wallet.recharge.minToast', { amount: formatMoney(minimumAmount.value) }))
    return
  }
  if (maximumAmount.value > 0 && value > maximumAmount.value) {
    showToast(t('wallet.recharge.maxToast', { amount: formatMoney(maximumAmount.value) }))
    return
  }

  const res = await rechargeOrder({
    typeId: channel.typeId,
    typeCode: channel.typeCode,
    channelId: channel.channelId,
    channelCode: channel.channelCode,
    // 金额发数字（真实客户端形态，`smoke_mobile.sh` 同口径）。
    payAmount: value,
  })
  if (!isApiSuccess(res)) return

  const data = getApiData(res)
  const orderNo = String(data?.orderNo ?? '')
  if (data?.paymentUrl) {
    // 去渠道页付款：整页跳转（与 java01-vue 一致，第三方页面不回 SPA）。
    // 记下单号（内存 + sessionStorage）：用户从渠道页返回时，落点换成结果页
    // ——「支付提交后的返回地址」应该是结果页，而不是一张已提交过的充值表单。
    // 两个地方都记：bfcache 恢复走内存，整页重载走 sessionStorage（见上方处理函数）。
    pendingOrderNo.value = orderNo
    if (orderNo) {
      try {
        sessionStorage.setItem(PENDING_RECHARGE_KEY, JSON.stringify({ orderNo, at: Date.now() }))
      } catch {
        /* 隐私模式等场景写不了，内存那份仍能兜 bfcache 路径 */
      }
    }
    window.location.href = data.paymentUrl
    return
  }
  // 渠道没给支付链接：直接进结果页（等待确认 + 记录/申诉入口）。
  router.replace({ path: '/recharge/result', query: orderNo ? { orderNo } : {} })
})

onMounted(() => {
  // 监听 bfcache 恢复（从渠道页返回）
  window.addEventListener('pageshow', onPageShow)
  // 没有 bfcache 的整页重载返回：识别 back_forward + 待确认单号，改道结果页；
  // 改道了就不再加载充值配置（这一屏已经不留人了）。
  if (redirectBackFromChannel()) return
  loadConfig()
})

onBeforeUnmount(() => {
  window.removeEventListener('pageshow', onPageShow)
})
</script>

<style scoped lang="scss">
.recharge {
  min-height: 100vh;
  padding: 0 var(--page-pad) calc(32px + env(safe-area-inset-bottom, 0px));
}

/* ---- Balance card ---- */
.recharge__balance-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 14px 0 18px;
  padding: 18px;
  border-radius: 16px;
  background: var(--color-primary);
  box-shadow: var(--titanium-shadow);
  color: var(--color-primary-foreground);

  span {
    font-size: 14px;
  }

  strong {
    font-size: 22px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: var(--brand-yellow);
  }
}

/* ---- Amount ---- */
.recharge__amount-card {
  margin-top: 0;
}

.recharge__amount-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.recharge__label {
  font-family: var(--font-display, var(--font-serif));
  font-size: 18px;
  font-weight: 700;
  color: var(--color-primary);
}

.recharge__quick {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-top: 12px;
}

.recharge__quick-item {
  height: 40px;
  border: 1px solid var(--color-divider);
  border-radius: 8px;
  background: var(--color-card-bg);
  color: var(--color-text);
  font-size: 13px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
}

.recharge__quick-item--active {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: var(--color-primary-foreground);
  box-shadow: inset 0 -3px 0 var(--brand-yellow);
}

.recharge__input-row {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 12px;
  padding: 0 12px;
  height: 48px;
  border: 1px solid var(--color-divider);
  border-radius: 8px;
  background: var(--color-card-bg);
}

.recharge__currency {
  font-size: 20px;
  font-weight: 600;
  color: var(--color-text);
}

.recharge__input {
  flex: 1;
  min-width: 0;
  padding: 0;
  border: 0;
  background: transparent;
  font-family: var(--font-sans);
  font-size: 18px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--color-text);

  &::placeholder {
    color: var(--ink-200);
  }
}

/* ---- Payment methods ---- */
.recharge__types {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
  margin-top: 14px;
}

.recharge__type {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 46px;
  padding: 0 10px;
  border: 1px solid var(--color-divider);
  border-radius: 8px;
  background: var(--color-card-bg);
  color: var(--color-text);
  font-size: 15px;
  font-weight: 600;
}

.recharge__type--active {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: var(--color-primary-foreground);
  box-shadow: inset 0 -3px 0 var(--brand-yellow);
}

/* ---- Optional multi-channel lines ---- */
.recharge__lines {
  margin-top: 14px;
  padding: 12px;
  border: 1px solid var(--color-divider);
  border-radius: 12px;
  background: var(--color-card-bg);
  box-shadow: var(--titanium-shadow);
}

.recharge__line-label {
  margin-bottom: 8px;
  font-size: 12px;
  color: var(--color-text-muted);
}

.recharge__line {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 10px;
  border-radius: 8px;
  background: var(--color-card-bg);
  border: 1px solid var(--color-divider);
  text-align: left;

  & + & {
    margin-top: 8px;
  }
}

.recharge__line--active {
  border-color: var(--color-primary);
  background: var(--color-accent-50);
}

.recharge__line-icon {
  width: 32px;
  height: 32px;
  border-radius: 6px;
  object-fit: contain;
}

.recharge__line-name {
  flex: 1;
  min-width: 0;
  font-size: 14px;
  font-weight: 600;

  @include ellipsis;
}

.recharge__radio {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 1.5px solid var(--ink-200);
  color: var(--color-primary-foreground);

  svg {
    width: 16px;
    height: 16px;
  }
}

.recharge__line--active .recharge__radio {
  background: var(--color-primary);
  border-color: var(--color-primary);
}

/* ---- Submit ---- */
.recharge__submit {
  margin-top: 16px;
}

.recharge__submit-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  font-size: 13px;
  color: var(--color-text-muted);

  em {
    font-style: normal;
    font-size: 16px;
    font-weight: 700;
    color: var(--color-text);
  }
}

/* ---- 规则卡 ---- */
.recharge__rules {
  margin-top: 16px;
}

.recharge__rules-head {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
}

.recharge__rules-badge {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: var(--radius-sm);
  background: var(--floor-2-tint);
  color: var(--color-text);

  svg {
    width: 20px;
    height: 20px;
  }
}

.recharge__rules-title {
  flex: 1;
  text-align: left;
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text);
}

.recharge__rules-toggle {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  color: var(--color-text-muted);
}

.recharge__rules-chevron {
  width: 16px;
  height: 16px;
  transition: transform var(--duration-fast) var(--ease-standard);
}

.recharge__rules-chevron--open {
  transform: rotate(180deg);
}

.recharge__rules-body {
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

.recharge__rules-heading {
  font-size: 14px !important;
  font-weight: 600;
  color: var(--color-text) !important;
}
</style>
