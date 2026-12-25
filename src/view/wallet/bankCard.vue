<template>
  <div class="payout">
    <div class="payout__nav">
      <WwBackButton :label="t('common.back')" :fallback="selectMode ? '/withdraw' : '/home'" />
    </div>

    <WwSectionHead
      :kicker="t('wallet.bankCard.kicker')"
      :title="t('wallet.bankCard.title')"
      :accent="t('wallet.bankCard.accent')"
      :sub="selectMode ? t('wallet.bankCard.selectSub') : t('wallet.bankCard.sub')"
    >
      <template #aside>
        <!-- TODO-ASSET: 银行卡 3D 图标（自制 SVG 占位，待替换为渲染图，见 doc/assets-pending.md） -->
        <img class="payout__head-icon" :src="assets.card" alt="" aria-hidden="true" />
      </template>
    </WwSectionHead>

    <!-- 已绑账户：选择模式点一行即回填并返回；无删除接口，不做解绑按钮 -->
    <div v-if="cards.length" class="payout__list">
      <button
        v-for="card in cards"
        :key="card.id ?? card.bankAccountNumber"
        type="button"
        class="payout__item"
        :class="{ 'payout__item--selectable': selectMode }"
        @click="onSelect(card)"
      >
        <span class="payout__item-media" aria-hidden="true">
          <img class="payout__item-icon" :src="assets.card" alt="" />
        </span>
        <span class="payout__item-main">
          <span class="payout__item-title">{{ card.bankName }}</span>
          <span class="payout__item-sub">{{ formatBankCardLabel(card) }}</span>
          <span v-if="card.fullRecipientName" class="payout__item-holder">
            {{ card.fullRecipientName }}
          </span>
        </span>
        <svg
          v-if="selectMode"
          class="payout__item-arrow"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="m9.5 6 6 6-6 6"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>
    </div>

    <WwEmpty
      v-else-if="!loading && !cards.length"
      tone="teal"
      :text="t('wallet.bankCard.empty')"
      :action-text="showAdd ? t('wallet.bankCard.add') : ''"
      @action="goAdd"
    />

    <!-- 新增入口：达到站点上限（maxBankCards）时隐藏，后端超限也会回 1020 -->
    <button v-if="showAdd" type="button" class="payout__add" @click="goAdd">
      <span class="payout__add-plus" aria-hidden="true">+</span>
      <span class="payout__add-main">
        <span class="payout__add-title">{{ t('wallet.bankCard.add') }}</span>
        <span class="payout__add-sub">{{ t('wallet.bankCard.addSub') }}</span>
      </span>
    </button>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import WwBackButton from '@/components/base/WwBackButton.vue'
import WwSectionHead from '@/components/base/WwSectionHead.vue'
import WwEmpty from '@/components/base/WwEmpty.vue'
import { assetUrl } from '@/utils/asset'
import { bankCardLimit } from '@/theme/siteConfig'
import {
  formatBankCardLabel,
  getApiData,
  mapPlayerWalletList,
  queryPlayerWalletList,
  saveWithdrawWallet,
} from '@/api/wallet'

/**
 * 收款账户列表（参考站 Payout account，规划书 §4.4.16）。
 *
 * - 从提现页带 `?select=1` 进来是**选择模式**：点一行写
 *   `sessionStorage.withdraw_selected_wallet` 并返回，提现页重新挂载后读回；
 * - 每人的绑卡上限是站点配置（`maxBankCards`，默认 1）：达到上限隐藏新增入口，
 *   后端超限另有 1020；
 * - 后端无删除接口 → **不提供解绑按钮**（§6.5 登记为省略）。
 */
const route = useRoute()
const router = useRouter()
const { t } = useI18n()

// TODO-ASSET: 银行卡图标是自制 SVG 占位，待替换为渲染图（清单见 doc/assets-pending.md）
const assets = { card: assetUrl('wallet/icon-card-3d.svg') }

const cards = ref([])
const loading = ref(true)
const selectMode = computed(() => route.query.select === '1')
const showAdd = computed(() => cards.value.length < bankCardLimit())

const loadList = async () => {
  loading.value = true
  try {
    const res = await queryPlayerWalletList()
    const data = getApiData(res, {})
    cards.value = mapPlayerWalletList(data).bankCard
  } catch {
    /* 拦截器已提示；空列表走空态 */
  } finally {
    loading.value = false
  }
}

const onSelect = (card) => {
  if (!selectMode.value) return
  saveWithdrawWallet(card)
  // 直接打开本页（无上一页）时 history.length 为 1，back() 会把人带出应用；
  // 与 WwBackButton 同款回落：换成 replace 到提现页。
  if (window.history.length > 1) {
    router.back()
    return
  }
  router.replace('/withdraw')
}

const goAdd = () => {
  router.push('/bank-card/add')
}

onMounted(loadList)
</script>

<style scoped lang="scss">
.payout {
  min-height: 100vh;
  padding: 0 var(--page-pad) calc(96px + env(safe-area-inset-bottom, 0px));
}

.payout__nav {
  padding: 16px 0 8px;
}

.payout__head-icon {
  width: 68px;
  height: 68px;
  object-fit: contain;
}

.payout__list {
  margin-top: 18px;
}

.payout__item {
  display: flex;
  align-items: center;
  gap: 14px;
  width: 100%;
  padding: 16px;
  border-radius: var(--radius-lg);
  background: var(--color-card-bg);
  border: 1px solid var(--titanium-edge);
  box-shadow: var(--titanium-shadow);
  text-align: left;

  & + & {
    margin-top: 12px;
  }
}

.payout__item--selectable {
  transition: transform var(--duration-fast) var(--ease-out-quart);

  &:active {
    transform: scale(0.985);
  }
}

/* 3D 卡占位 */
.payout__item-media {
  position: relative;
  flex: none;
  width: 62px;
  height: 46px;
}

.payout__item-icon {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.payout__item-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.payout__item-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text);

  @include ellipsis;
}

.payout__item-sub {
  font-size: 13px;
  color: var(--color-text-muted);

  @include ellipsis;
}

.payout__item-holder {
  font-size: 12px;
  color: var(--color-text-muted);

  @include ellipsis;
}

.payout__item-arrow {
  flex: none;
  width: 20px;
  height: 20px;
  color: var(--color-chevron);
}

.payout__add {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  margin-top: 14px;
  padding: 16px;
  border-radius: var(--radius-lg);
  border: 1.5px dashed var(--ink-200);
  text-align: left;
}

.payout__add-plus {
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

.payout__add-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.payout__add-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text);
}

.payout__add-sub {
  font-size: 13px;
  color: var(--color-text-muted);
}
</style>
