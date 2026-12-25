<template>
  <div class="history">
    <div class="history__nav">
      <WwBackButton :label="t('common.back')" fallback="/home" />
    </div>

    <WwSectionHead
      :title="t('wallet.history.cashoutTitle')"
      :accent="t('wallet.history.cashoutAccent')"
      :sub="t('wallet.history.cashoutSub')"
    >
      <template #aside>
        <!-- TODO-ASSET: 清单便签 3D 图标（自制 SVG 占位，待替换为渲染图，见 doc/assets-pending.md） -->
        <img class="history__head-icon" :src="assets.head" alt="" aria-hidden="true" />
      </template>
    </WwSectionHead>

    <div class="history__filters">
      <WwSegment v-model="status" :items="statusItems" scrollable />
    </div>
    <p v-if="status !== 'all'" class="history__note">{{ t('wallet.history.showingLoaded') }}</p>

    <RefreshLoadList :key="status" class="history__list" :fetch-data="fetchData" item-key="orderId">
      <template #default="{ item }">
        <article class="record">
          <div class="record__head">
            <span class="record__title">
              {{ item.typeName || t('wallet.history.cashoutFallback') }}
            </span>
            <WwChip size="sm" :tone="toneOf(item.orderStatus)">
              {{ statusText(item.orderStatus) }}
            </WwChip>
          </div>

          <!-- withdrawAmount 是到账净额；手续费另列 -->
          <div class="record__amount">{{ formatMoney(item.withdrawAmount) }}</div>

          <div class="record__meta">
            <span>{{ t('wallet.history.fee', { amount: formatMoney(item.withdrawFee) }) }}</span>
            <span>{{ item.orderDate }}</span>
          </div>

          <div v-if="item.orderNo" class="record__order-no">{{ item.orderNo }}</div>
        </article>
      </template>

      <template #empty>
        <WwEmpty tone="teal" :text="emptyText" />
      </template>
    </RefreshLoadList>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import WwBackButton from '@/components/base/WwBackButton.vue'
import WwSectionHead from '@/components/base/WwSectionHead.vue'
import WwChip from '@/components/base/WwChip.vue'
import WwEmpty from '@/components/base/WwEmpty.vue'
import WwSegment from '@/components/base/WwSegment.vue'
import RefreshLoadList from '@/components/base/RefreshLoadList.vue'
import { assetUrl } from '@/utils/asset'
import { formatMoney } from '@/utils/tenant'
import { usePagedStatusList } from '@/composables/usePagedStatusList'
import {
  getApiData,
  mapWithdrawOrder,
  queryWithdrawOrderList,
  withdrawOrderStatusKind,
} from '@/api/withdraw'

/**
 * 提现记录（参考站 Cash-out history，规划书 §4.4.14）。
 *
 * - 状态枚举走**提现单那一套**（3 完成 / 2 失败 / 其余含 1 处理中），
 *   与充值单不同，禁止互换（§9-C10）；
 * - 行内展示到账净额（withdrawAmount）与手续费（withdrawFee）；
 * - 状态过滤为客户端过滤 + 有界预取（与充值记录同一套 composable）。
 */
const { t } = useI18n()

// TODO-ASSET: 图标是自制 SVG 占位，待替换为渲染图（清单见 doc/assets-pending.md）
const assets = { head: assetUrl('wallet/icon-receipt-3d.svg') }

const statusItems = computed(() => [
  // key 与 kindOf 的语义分组对齐（success/failed/pending），见充值记录页注释。
  { key: 'all', label: t('wallet.history.statusAll') },
  { key: 'pending', label: t('wallet.history.statusProcessing') },
  { key: 'success', label: t('wallet.history.statusCompleted') },
  { key: 'failed', label: t('wallet.history.statusFailed') },
])

const kindOf = (orderStatus) => withdrawOrderStatusKind(orderStatus)

/** 空态文案：真没记录 vs 当前筛选没命中（底层有数据），两个含义分开。 */
const emptyText = computed(() =>
  status.value === 'all' ? t('wallet.history.emptyWithdraw') : t('common.list.filterEmpty'),
)

const { selected: status, fetchData } = usePagedStatusList({
  fetchPage: async (page) => {
    const res = await queryWithdrawOrderList({ pageNum: page, pageSize: 10 })
    const data = getApiData(res, { list: [] })
    return (data?.list ?? []).map(mapWithdrawOrder)
  },
  kindOf: (item) => kindOf(item.orderStatus),
})

/** 状态文案：pending → Processing（9-G3 统一用词）、success → Completed、failed → Failed。 */
const statusText = (orderStatus) => {
  const kind = kindOf(orderStatus)
  if (kind === 'success') return t('wallet.history.statusCompleted')
  if (kind === 'failed') return t('wallet.history.statusFailed')
  return t('wallet.history.statusProcessing')
}

const toneOf = (orderStatus) => {
  const kind = kindOf(orderStatus)
  if (kind === 'success') return 'success'
  if (kind === 'failed') return 'danger'
  return 'warning'
}
</script>

<style scoped lang="scss">
.history {
  min-height: 100vh;
  padding: 0 var(--page-pad) calc(96px + env(safe-area-inset-bottom, 0px));
}

.history__nav {
  padding: 16px 0 8px;
}

.history__head-icon {
  width: 66px;
  height: 66px;
  object-fit: contain;
}

.history__filters {
  margin-top: 18px;
}

.history__note {
  margin-top: 10px;
  font-size: 12px;
  color: var(--color-text-muted);
}

.history__list {
  margin-top: 14px;
}

.record {
  padding: 16px;
  border-radius: var(--radius-lg);
  background: var(--color-card-bg);
  border: 1px solid var(--titanium-edge);
  box-shadow: var(--titanium-shadow);

  & + & {
    margin-top: 12px;
  }
}

.record__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.record__title {
  flex: 1;
  min-width: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text);

  @include ellipsis;
}

.record__amount {
  margin-top: 10px;
  font-size: 22px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--color-text);
}

.record__meta {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  margin-top: 8px;
  font-size: 12px;
  color: var(--color-text-muted);

  span {
    @include ellipsis;
  }
}

.record__order-no {
  margin-top: 6px;

  @include mono-label;

  color: var(--color-text-muted);
  text-transform: none;
  letter-spacing: 0.02em;
  word-break: break-all;
}
</style>
