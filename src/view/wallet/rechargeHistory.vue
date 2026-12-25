<template>
  <div class="history">
    <div class="history__nav">
      <WwBackButton :label="t('common.back')" fallback="/home" />
      <button type="button" class="history__appeal-link" @click="router.push('/recharge-appeal')">
        {{ t('wallet.history.appeal') }}
      </button>
    </div>

    <WwSectionHead
      :title="t('wallet.history.topupTitle')"
      :accent="t('wallet.history.topupAccent')"
      :sub="t('wallet.history.topupSub')"
    >
      <template #aside>
        <!-- TODO-ASSET: 清单便签 3D 图标（自制 SVG 占位，待替换为渲染图，见 doc/assets-pending.md） -->
        <img class="history__head-icon" :src="assets.head" alt="" aria-hidden="true" />
      </template>
    </WwSectionHead>

    <!-- 状态筛选：客户端化（后端参数只有 pageNum/pageSize），选中时有界预取 -->
    <div class="history__filters">
      <WwSegment v-model="status" :items="statusItems" scrollable />
    </div>
    <p v-if="status !== 'all'" class="history__note">{{ t('wallet.history.showingLoaded') }}</p>

    <!-- key 随筛选变：切换状态整列表重挂，游标从第一页重新预取 -->
    <RefreshLoadList :key="status" class="history__list" :fetch-data="fetchData" item-key="orderId">
      <template #default="{ item }">
        <article class="record">
          <div class="record__head">
            <span class="record__title">
              {{ item.typeName || t('wallet.history.topupFallback') }}
            </span>
            <WwChip size="sm" :tone="toneOf(item.orderStatus)">
              {{ statusText(item.orderStatus) }}
            </WwChip>
          </div>

          <div class="record__amount">{{ formatMoney(item.rechargeAmount) }}</div>

          <div class="record__meta">
            <span>{{ item.channelName }}</span>
            <span>{{ item.orderDate }}</span>
          </div>

          <div v-if="item.orderNo" class="record__order-no">{{ item.orderNo }}</div>

          <!-- 未成功入账的单行内申诉（已入账的单没有申诉的必要） -->
          <button
            v-if="kindOf(item.orderStatus) !== 'success'"
            type="button"
            class="record__appeal"
            @click="openAppeal(item)"
          >
            {{ t('wallet.history.appeal') }}
          </button>
        </article>
      </template>

      <template #empty>
        <WwEmpty tone="orange" :text="emptyText" />
      </template>
    </RefreshLoadList>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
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
  mapRechargeOrder,
  queryRechargeOrderList,
  rechargeOrderStatusKind,
} from '@/api/recharge'

/**
 * 充值记录（参考站 Top-up history，规划书 §4.4.13）。
 *
 * - 状态 chips 是**客户端过滤**：后端不支持按状态查询；选中时由
 *   usePagedStatusList 有界预取（≤5 页）直到凑满一页或加载完；
 * - 状态枚举走充值单那一套（1 成功 / 2 失败 / 其余待处理），
 *   **不要和提现单互换**（§9-C10）；
 * - 未成功订单行内给 Appeal 入口（可带 orderId 直达申诉页）。
 */
const router = useRouter()
const { t } = useI18n()

// TODO-ASSET: 图标是自制 SVG 占位，待替换为渲染图（清单见 doc/assets-pending.md）
const assets = { head: assetUrl('wallet/icon-receipt-3d.svg') }

const statusItems = computed(() => [
  // key 与 kindOf 的语义分组对齐（success/failed/pending）：过滤就是
  // 「kind === 选中的 key」这一条判断，key 写错不会报错，只会永远空列表。
  { key: 'all', label: t('wallet.history.statusAll') },
  { key: 'pending', label: t('wallet.history.statusPending') },
  { key: 'success', label: t('wallet.history.statusCompleted') },
  { key: 'failed', label: t('wallet.history.statusFailed') },
])

const kindOf = (orderStatus) => rechargeOrderStatusKind(orderStatus)

/** 空态文案：真没记录 vs 当前筛选没命中（底层有数据），两个含义分开。 */
const emptyText = computed(() =>
  status.value === 'all' ? t('wallet.history.emptyRecharge') : t('common.list.filterEmpty'),
)

const { selected: status, fetchData } = usePagedStatusList({
  fetchPage: async (page) => {
    const res = await queryRechargeOrderList({ pageNum: page, pageSize: 10 })
    const data = getApiData(res, { list: [] })
    return (data?.list ?? []).map(mapRechargeOrder)
  },
  kindOf: (item) => kindOf(item.orderStatus),
})

/** 状态文案：pending → Pending、success → Completed、failed → Failed。 */
const statusText = (orderStatus) => {
  const kind = kindOf(orderStatus)
  if (kind === 'success') return t('wallet.history.statusCompleted')
  if (kind === 'failed') return t('wallet.history.statusFailed')
  return t('wallet.history.statusPending')
}

const toneOf = (orderStatus) => {
  const kind = kindOf(orderStatus)
  if (kind === 'success') return 'success'
  if (kind === 'failed') return 'danger'
  return 'warning'
}

const openAppeal = (item) => {
  router.push({ path: '/recharge-appeal', query: { orderId: String(item.orderId ?? '') } })
}
</script>

<style scoped lang="scss">
.history {
  min-height: 100vh;
  padding: 0 var(--page-pad) calc(96px + env(safe-area-inset-bottom, 0px));
}

.history__nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 0 8px;
}

.history__appeal-link {
  height: 36px;
  padding: 0 16px;
  border-radius: var(--radius-full);
  background: var(--color-card-bg);
  border: 1px solid var(--titanium-edge);
  box-shadow: var(--titanium-shadow);
  font-size: 13px;
  font-weight: 600;
  color: var(--color-text);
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

/* ---- 记录卡 ---- */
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

.record__appeal {
  margin-top: 12px;
  height: 34px;
  padding: 0 18px;
  border-radius: var(--radius-full);
  background: var(--color-primary);
  color: var(--color-primary-foreground);
  font-size: 13px;
  font-weight: 600;
}
</style>
