<template>
  <div class="add-card">
    <div class="add-card__nav">
      <WwBackButton :label="t('common.back')" fallback="/bank-card" />
    </div>

    <WwSectionHead
      :kicker="t('wallet.addBankCard.kicker')"
      :title="t('wallet.addBankCard.title')"
      :accent="t('wallet.addBankCard.accent')"
      :sub="walletMode ? t('wallet.addBankCard.walletSub') : t('wallet.addBankCard.bankSub')"
    >
      <template #aside>
        <!-- TODO-ASSET: 银行卡 3D 图标（自制 SVG 占位，待替换为渲染图，见 doc/assets-pending.md） -->
        <img class="add-card__head-icon" :src="assets.card" alt="" aria-hidden="true" />
      </template>
    </WwSectionHead>

    <WwCard class="add-card__form" radius="xl">
      <!-- 渠道下拉：底部弹层选择（渠道是运营配的，不写死 GCash/Maya） -->
      <button type="button" class="add-card__field add-card__field--select" @click="openPicker">
        <span
          class="add-card__field-value"
          :class="{ 'add-card__field-value--empty': !form.bankCode }"
        >
          {{ form.bankName || t('wallet.addBankCard.channelLabel') }}
        </span>
        <svg class="add-card__chevron" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="m8 10 4 4 4-4"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>

      <input
        class="add-card__field"
        inputmode="numeric"
        autocomplete="off"
        :maxlength="lengthRule.maxLength"
        :placeholder="t('wallet.addBankCard.accountPlaceholder')"
        :value="form.bankAccountNumber"
        :aria-label="t('wallet.addBankCard.accountLabel')"
        @input="onAccountInput"
      />
      <input
        class="add-card__field"
        inputmode="numeric"
        autocomplete="off"
        :maxlength="lengthRule.maxLength"
        :placeholder="t('wallet.addBankCard.confirmPlaceholder')"
        :value="confirmAccountNumber"
        :aria-label="t('wallet.addBankCard.confirmLabel')"
        @input="onConfirmInput"
      />
      <input
        class="add-card__field"
        autocomplete="off"
        :maxlength="64"
        :placeholder="t('wallet.addBankCard.namePlaceholder')"
        :value="form.fullRecipientName"
        :aria-label="t('wallet.addBankCard.nameLabel')"
        @input="onNameInput"
      />

      <p class="add-card__secure">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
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
        {{ t('wallet.addBankCard.secure') }}
      </p>

      <WwPillButton
        class="add-card__save"
        :disabled="!formValid"
        :loading="submitting"
        @click="submit"
      >
        {{ t('wallet.addBankCard.save') }}
      </WwPillButton>
    </WwCard>

    <!-- 渠道选择弹层 -->
    <van-popup
      v-model:show="showPicker"
      class="add-card__picker"
      position="bottom"
      round
      :style="{ overflow: 'hidden' }"
    >
      <div class="add-card__picker-body">
        <h2 class="add-card__picker-title">{{ t('wallet.addBankCard.channelLabel') }}</h2>
        <button
          v-for="option in banks"
          :key="option.bankCode"
          type="button"
          class="add-card__picker-item"
          :class="{ 'add-card__picker-item--active': form.bankCode === option.bankCode }"
          @click="selectBank(option)"
        >
          {{ option.bankName }}
          <svg
            v-if="form.bankCode === option.bankCode"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="m6 12.5 4 4L18 8"
              stroke="currentColor"
              stroke-width="2.2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
        <p v-if="!banks.length" class="add-card__picker-empty">
          {{ t('wallet.addBankCard.bankEmpty') }}
        </p>
      </div>
    </van-popup>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { showToast } from 'vant'
import WwBackButton from '@/components/base/WwBackButton.vue'
import WwSectionHead from '@/components/base/WwSectionHead.vue'
import WwCard from '@/components/base/WwCard.vue'
import WwPillButton from '@/components/base/WwPillButton.vue'
import { assetUrl } from '@/utils/asset'
import { getTenantConfig } from '@/utils/tenant'
import { bankAccountRule } from '@/theme/siteConfig'
import {
  bankAccountRuleForKind,
  isEmailAccount,
  isPhoneAccount,
  phoneAccountRule,
  sanitizeBankAccount,
  sanitizePhoneAccount,
} from '@/theme/siteConfigRules'
import {
  addPlayerWallet,
  buildBankWalletPayload,
  getApiData,
  getBankCodeList,
  isApiSuccess,
  mapBankOption,
} from '@/api/wallet'

/**
 * 新增收款账户（参考站 Payout account 表单，规划书 §4.4.17）。
 *
 * - `walletOnly`（菲律宾）形态：渠道下拉 + 手机号账号（10 位、9 开头，
 *   `siteConfigRules.phoneAccountRule/isPhoneAccount`）+ 确认账号 + 姓名；
 * - 非 walletOnly 兜底：按渠道的 `accountType`（digits/email/text）切换
 *   输入过滤与长度规则（站点配置，不写死）；
 * - 确认账号必须与账号一致；提交按钮在校验全过前保持灰色禁用态；
 * - 成功回列表页（列表重新挂载拉新数据）；1020 超限由拦截器 toast。
 */
const router = useRouter()
const { t } = useI18n()

const tenant = getTenantConfig()
const walletMode = tenant.walletOnly === true
const accountRule = bankAccountRule()
const phoneRule = phoneAccountRule()

// TODO-ASSET: 银行卡图标是自制 SVG 占位，待替换为渲染图（清单见 doc/assets-pending.md）
const assets = { card: assetUrl('wallet/icon-card-3d.svg') }

const form = reactive({
  bankCode: '',
  bankName: '',
  bankAccountNumber: '',
  fullRecipientName: '',
})
const confirmAccountNumber = ref('')
const banks = ref([])
const showPicker = ref(false)
const submitting = ref(false)
/** 渠道的账号类型（digits/email/text，00066）；walletOnly 固定按手机号处理。 */
const accountKind = ref('digits')

const lengthRule = computed(() =>
  walletMode ? phoneRule : bankAccountRuleForKind(accountRule, accountKind.value),
)

const accountSanitizer = (value) =>
  walletMode
    ? sanitizePhoneAccount(value)
    : sanitizeBankAccount(value, accountRule, accountKind.value)

const onAccountInput = (event) => {
  form.bankAccountNumber = accountSanitizer(event?.target?.value)
}

const onConfirmInput = (event) => {
  confirmAccountNumber.value = accountSanitizer(event?.target?.value)
}

const onNameInput = (event) => {
  form.fullRecipientName = String(event?.target?.value ?? '').slice(0, 64)
}

const accountValid = computed(() => {
  const account = form.bankAccountNumber
  if (!account) return false
  if (walletMode) return isPhoneAccount(account)
  const rule = bankAccountRuleForKind(accountRule, accountKind.value)
  if (account.length < rule.minLength || account.length > rule.maxLength) return false
  if (accountKind.value === 'email') return isEmailAccount(account)
  return true
})

const formValid = computed(
  () =>
    Boolean(form.bankCode) &&
    accountValid.value &&
    confirmAccountNumber.value === form.bankAccountNumber &&
    confirmAccountNumber.value.length > 0 &&
    Boolean(form.fullRecipientName.trim()),
)

const loadBanks = async () => {
  try {
    const res = await getBankCodeList()
    const data = getApiData(res, [])
    banks.value = (Array.isArray(data) ? data : []).map(mapBankOption)
  } catch {
    /* 拦截器已提示；空列表在弹层里给空态 */
  }
}

const openPicker = () => {
  if (!banks.value.length) {
    showToast(t('wallet.addBankCard.bankEmpty'))
    return
  }
  showPicker.value = true
}

const selectBank = (option) => {
  form.bankCode = option.bankCode
  form.bankName = option.bankName
  accountKind.value = option.accountType ?? 'digits'
  // 换渠道后账号规则可能变（位数/类型），已输入的账号按新规则重过滤一遍，
  // 免得把一个不可能合法的账号留在框里到提交才被打回。
  form.bankAccountNumber = accountSanitizer(form.bankAccountNumber)
  confirmAccountNumber.value = accountSanitizer(confirmAccountNumber.value)
  showPicker.value = false
}

const submit = async () => {
  if (submitting.value) return
  if (!form.bankCode) {
    showToast(t('wallet.addBankCard.channelRequired'))
    return
  }
  if (!form.bankAccountNumber) {
    showToast(t('wallet.addBankCard.accountRequired'))
    return
  }
  if (!accountValid.value) {
    showToast(
      walletMode
        ? t('wallet.addBankCard.phoneInvalid')
        : t('wallet.addBankCard.accountLength', {
            min: lengthRule.value.minLength,
            max: lengthRule.value.maxLength,
          }),
    )
    return
  }
  if (confirmAccountNumber.value !== form.bankAccountNumber) {
    showToast(t('wallet.addBankCard.confirmMismatch'))
    return
  }
  if (!form.fullRecipientName.trim()) {
    showToast(t('wallet.addBankCard.nameRequired'))
    return
  }

  submitting.value = true
  try {
    const res = await addPlayerWallet(
      buildBankWalletPayload({ ...form, fullRecipientName: form.fullRecipientName.trim() }),
    )
    if (!isApiSuccess(res)) {
      // 1019（已绑过）/1020（超限）由拦截器按错误码 toast，这里不重复弹。
      return
    }
    showToast(t('wallet.addBankCard.addSuccess'))
    router.back()
  } catch {
    showToast(t('wallet.addBankCard.addFailed'))
  } finally {
    submitting.value = false
  }
}

onMounted(loadBanks)
</script>

<style scoped lang="scss">
.add-card {
  min-height: 100vh;
  padding: 0 var(--page-pad) calc(96px + env(safe-area-inset-bottom, 0px));
}

.add-card__nav {
  padding: 16px 0 8px;
}

.add-card__head-icon {
  width: 68px;
  height: 68px;
  object-fit: contain;
}

.add-card__form {
  margin-top: 18px;
}

.add-card__field {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  height: 54px;
  padding: 0 16px;
  border-radius: var(--radius-md);
  border: 1px solid var(--ink-100);
  background: var(--color-card-bg);
  font-family: var(--font-sans);
  font-size: 15px;
  color: var(--color-text);

  &::placeholder {
    color: var(--color-placeholder);
  }

  & + & {
    margin-top: 12px;
  }
}

.add-card__field--select {
  text-align: left;
}

.add-card__field-value {
  flex: 1;
  min-width: 0;

  @include ellipsis;
}

.add-card__field-value--empty {
  color: var(--color-placeholder);
}

.add-card__chevron {
  flex: none;
  width: 18px;
  height: 18px;
  color: var(--color-chevron);
}

.add-card__secure {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-top: 16px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--color-text-muted);

  svg {
    flex: none;
    width: 18px;
    height: 18px;
    margin-top: 1px;
    color: var(--color-status-success);
  }
}

.add-card__save {
  margin-top: 18px;
}

/* ---- 渠道弹层 ---- */
.add-card__picker {
  /* 不用 transform 居中（与 vant 滑入动画抢 transform 会卡死动画）。 */
  left: max(0px, calc((100vw - var(--content-max)) / 2));
  right: max(0px, calc((100vw - var(--content-max)) / 2));
  width: auto;
}

.add-card__picker-body {
  max-height: min(420px, 70vh);
  overflow-y: auto;
  padding: 20px var(--page-pad) calc(16px + env(safe-area-inset-bottom, 0px));
}

.add-card__picker-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--color-text);
}

.add-card__picker-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  width: 100%;
  margin-top: 10px;
  padding: 14px 16px;
  border-radius: var(--radius-md);
  background: var(--ink-50);
  font-size: 15px;
  font-weight: 500;
  color: var(--color-text);
  text-align: left;

  svg {
    width: 20px;
    height: 20px;
    color: var(--color-status-success);
  }
}

.add-card__picker-item--active {
  background: var(--color-accent-50);
  color: var(--color-accent-600);
  font-weight: 600;
}

.add-card__picker-empty {
  margin-top: 16px;
  font-size: 13px;
  color: var(--color-text-muted);
  text-align: center;
}
</style>
