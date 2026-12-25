<template>
  <div class="flow">
    <div class="flow__nav">
      <WwBackButton :label="t('common.back')" fallback="/home" />
    </div>

    <WwSectionHead
      :kicker="t('wallet.fundFlow.kicker')"
      :title="t('wallet.fundFlow.title')"
      :sub="t('wallet.fundFlow.sub')"
    >
      <template #aside>
        <!-- TODO-ASSET: 增长柱 3D 图标（自制 SVG 占位，待替换为渲染图，见 doc/assets-pending.md） -->
        <img class="flow__head-icon" :src="assets.head" alt="" aria-hidden="true" />
      </template>
    </WwSectionHead>

    <!-- Credits trend：7/14/30D 切换（切窗口重新拉取，见 useFundFlow） -->
    <WwCard class="flow__trend" radius="xl">
      <div class="flow__trend-head">
        <h2 class="flow__trend-title">{{ t('wallet.fundFlow.trendTitle') }}</h2>
        <div class="flow__trend-segment">
          <WwSegment v-model="daysModel" :items="dayItems" />
        </div>
      </div>

      <div class="flow__trend-label">{{ t('wallet.fundFlow.lastDays', { days }) }}</div>
      <div class="flow__trend-total">{{ formatMoney(summary.total.toFixed(2)) }}</div>

      <p v-if="!summary.count" class="flow__trend-empty">
        {{ t('wallet.fundFlow.trendEmpty') }}
      </p>

      <div class="flow__chart" aria-hidden="true">
        <span
          v-for="point in summary.points"
          :key="point.key"
          class="flow__bar-slot"
          :title="point.label"
        >
          <i
            class="flow__bar"
            :class="{ 'flow__bar--filled': point.amount > 0 }"
            :style="{ height: barHeight(point) }"
          ></i>
        </span>
      </div>

      <div class="flow__axis">
        <span>{{ summary.points[0]?.label }}</span>
        <span>{{ midLabel }}</span>
        <span class="flow__axis-today">{{ t('wallet.fundFlow.today') }}</span>
      </div>

      <div class="flow__stats">
        <div class="flow__stat">
          <span>{{ t('wallet.fundFlow.dailyAverage') }}</span>
          <em>{{ formatMoney(summary.average.toFixed(2)) }}</em>
        </div>
        <div class="flow__stat">
          <span>{{ t('wallet.fundFlow.bestDay') }}</span>
          <em>{{ summary.best === null ? '—' : formatMoney(summary.best.toFixed(2)) }}</em>
        </div>
        <div class="flow__stat">
          <span>{{ t('wallet.fundFlow.previousPeriod') }}</span>
          <em>{{ formatMoney(summary.previous.toFixed(2)) }}</em>
        </div>
      </div>
    </WwCard>

    <!-- NET 卡：余额 + 本窗口的 Money in / Money out（口径写在卡上） -->
    <WwCard class="flow__net" radius="xl">
      <div class="flow__net-label">{{ t('wallet.fundFlow.net') }}</div>
      <div class="flow__net-amount">
        <span class="flow__net-currency">{{ currencySymbol }}</span>
        {{ balance }}
      </div>
      <div class="flow__net-note">{{ t('wallet.fundFlow.netNote') }}</div>

      <div class="flow__net-cells">
        <div class="flow__net-cell flow__net-cell--in">
          <span class="flow__net-cell-title">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M7 7l10 10M17 9v8H9"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            {{ t('wallet.fundFlow.moneyIn') }}
          </span>
          <em>+{{ formatMoney(summary.moneyIn.toFixed(2)) }}</em>
        </div>
        <div class="flow__net-cell">
          <span class="flow__net-cell-title">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M17 17 7 7M7 15V7h8"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            {{ t('wallet.fundFlow.moneyOut') }}
          </span>
          <em>-{{ formatMoney(Math.abs(summary.moneyOut).toFixed(2)) }}</em>
        </div>
      </div>
    </WwCard>

    <!-- 明细列表：按站点日期分组（新在前），金额正负着色 -->
    <div v-if="groups.length" class="flow__records">
      <section v-for="group in groups" :key="group.date" class="flow__group">
        <div class="flow__group-head">
          <span class="flow__group-day">
            {{ group.date === todayKey ? t('wallet.fundFlow.today') : group.date }}
          </span>
          <!-- 日期只在「今天」这组补一行（分组头写的是 Today / YYYY-MM-DD，见
               §4.4.8）；其余组首列已经是日期本体，再补一行就是同一个字符串写两遍。 -->
          <span v-if="group.date === todayKey" class="flow__group-date">{{ group.date }}</span>
        </div>

        <article v-for="item in group.items" :key="item.id || item.orderNo" class="flow__row">
          <span
            class="flow__row-icon"
            :class="{ 'flow__row-icon--in': item.changeAmount > 0 }"
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" fill="none">
              <path
                v-if="item.changeAmount > 0"
                d="M7 7l10 10M17 9v8H9"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <path
                v-else
                d="M17 17 7 7M7 15V7h8"
                stroke="currentColor"
                stroke-width="2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </span>

          <span class="flow__row-main">
            <span class="flow__row-title">{{ item.description }}</span>
            <span class="flow__row-sub">
              {{ timeOf(item.createTime) }}
              <template v-if="item.changeType"> · {{ item.changeType }}</template>
            </span>
          </span>

          <em class="flow__row-amount" :class="{ 'flow__row-amount--in': item.changeAmount > 0 }">
            {{ signedAmount(item.changeAmount) }}
          </em>
        </article>
      </section>

      <button v-if="hasMore" type="button" class="flow__more" @click="loadMore">
        {{ loading ? t('common.loading') : t('common.loadMore') }}
      </button>
      <p v-if="partial" class="flow__partial">{{ t('wallet.fundFlow.partial') }}</p>
    </div>

    <WwEmpty v-else-if="!loading" tone="orange" :text="t('wallet.fundFlow.empty')" />
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import WwBackButton from '@/components/base/WwBackButton.vue'
import WwSectionHead from '@/components/base/WwSectionHead.vue'
import WwCard from '@/components/base/WwCard.vue'
import WwEmpty from '@/components/base/WwEmpty.vue'
import WwSegment from '@/components/base/WwSegment.vue'
import { assetUrl } from '@/utils/asset'
import { formatMoney, getTenantConfig } from '@/utils/tenant'
import { siteTodayKey } from '@/utils/fundFlow'
import { useFundFlow } from '@/composables/useFundFlow'
import { useAppStore } from '@/stores/app'

/**
 * 资金流水（参考站 Activity，规划书 §4.4.8）。
 *
 * - 趋势与 NET 都是前端聚合（会员维度接口 + 站点时区日期），分类筛选
 *   本期不做（`changeType` 是自由文本，需后端枚举，§11-7）；
 * - 只显示已加载记录；到 5 页封顶或数据不全时标 `Partial data`；
 * - 非 keep-alive 的二级页：每次进入重新 mount、重新拉。
 */
const { t } = useI18n()
const appStore = useAppStore()

// TODO-ASSET: 增长柱图标是自制 SVG 占位，待替换为渲染图（清单见 doc/assets-pending.md）
const assets = { head: assetUrl('wallet/icon-trend-3d.svg') }

const currencySymbol = getTenantConfig().currencySymbol
const timezone = getTenantConfig().timezone
const balance = computed(() => appStore.playerInfo.amount || '0')
const todayKey = siteTodayKey(timezone)

const { days, summary, groups, loading, hasMore, partial, load, loadMore, setDays } = useFundFlow()

/** 7D / 14D / 30D 分段（v-model 直接落在 composable 的 days 上，切窗重拉）。 */
const dayItems = computed(() => [
  { key: '7', label: t('wallet.fundFlow.days7') },
  { key: '14', label: t('wallet.fundFlow.days14') },
  { key: '30', label: t('wallet.fundFlow.days30') },
])
const daysModel = computed({
  get: () => String(days.value),
  set: (value) => setDays(Number(value)),
})

const midLabel = computed(() => {
  const points = summary.value.points
  return points[Math.floor(points.length / 2)]?.label ?? ''
})

/** 柱子高度：按窗口内最大值归一，最小值压 8% 保证看得到（空日给一个矮桩）。 */
const barHeight = (point) => {
  if (!point.amount || point.amount <= 0) return '8%'
  return `${Math.max(12, Math.round((point.amount / summary.value.max) * 100))}%`
}

/** 明细行的时间：墙上时间串的 HH:mm。 */
const timeOf = (createTime) => String(createTime ?? '').slice(11, 16)

const signedAmount = (amount) => {
  const value = Number(amount) || 0
  const sign = value > 0 ? '+' : '-'
  return `${sign}${formatMoney(Math.abs(value).toFixed(2))}`
}

onMounted(load)
</script>

<style scoped lang="scss">
.flow {
  min-height: 100vh;
  padding: 0 var(--page-pad) calc(96px + env(safe-area-inset-bottom, 0px));
}

.flow__nav {
  padding: 16px 0 8px;
}

.flow__head-icon {
  width: 68px;
  height: 68px;
  object-fit: contain;
}

/* ---- 趋势卡 ---- */
.flow__trend {
  margin-top: 16px;
}

.flow__trend-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.flow__trend-title {
  font-size: 17px;
  font-weight: 700;
  color: var(--color-text);
}

.flow__trend-segment {
  width: 170px;
}

.flow__trend-label {
  margin-top: 22px;
  font-size: 13px;
  color: var(--color-text-muted);
}

.flow__trend-total {
  margin-top: 4px;
  font-size: 32px;
  font-weight: 700;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  color: var(--color-text);
}

.flow__trend-empty {
  margin-top: 26px;
  text-align: center;
  font-size: 13px;
  line-height: 1.5;
  color: var(--color-text-muted);
}

.flow__chart {
  display: flex;
  align-items: flex-end;
  gap: 4px;
  height: 96px;
  margin-top: 18px;
}

.flow__bar-slot {
  flex: 1;
  min-width: 0;
  height: 100%;
  display: flex;
  align-items: flex-end;
}

.flow__bar {
  width: 100%;
  border-radius: var(--radius-full);
  background: var(--ink-100);
}

.flow__bar--filled {
  background: var(--color-accent);
}

.flow__axis {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 10px;
  font-size: 12px;
  color: var(--color-text-muted);
}

.flow__axis-today {
  color: var(--color-accent);
  font-weight: 600;
}

.flow__stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1px;
  margin-top: 18px;
  border-radius: var(--radius-md);
  background: var(--color-divider);
  overflow: hidden;
}

.flow__stat {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 12px 10px;
  background: var(--titanium-2);

  span {
    font-size: 11px;
    color: var(--color-text-muted);

    @include ellipsis;
  }

  em {
    font-style: normal;
    font-size: 14px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: var(--color-text);

    @include ellipsis;
  }
}

/* ---- NET 卡 ---- */
.flow__net {
  margin-top: 14px;
}

.flow__net-label {
  @include mono-label;

  color: var(--color-text-muted);
}

.flow__net-amount {
  margin-top: 8px;
  font-size: 38px;
  font-weight: 700;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  color: var(--color-text);
}

.flow__net-currency {
  font-size: 22px;
  font-weight: 600;
  color: var(--color-text-muted);
}

.flow__net-note {
  margin-top: 4px;
  font-size: 12px;
  color: var(--color-text-muted);
}

.flow__net-cells {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
  margin-top: 16px;
}

.flow__net-cell {
  padding: 12px 14px;
  border-radius: var(--radius-md);
  background: var(--ink-50);

  em {
    display: block;
    margin-top: 6px;
    font-style: normal;
    font-size: 17px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: var(--color-text);
  }
}

.flow__net-cell--in {
  background: var(--floor-3-tint);

  em {
    color: var(--color-status-success);
  }
}

.flow__net-cell-title {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--color-text-muted);

  svg {
    width: 14px;
    height: 14px;
  }
}

/* ---- 明细列表 ---- */
.flow__records {
  margin-top: 20px;
}

.flow__group + .flow__group {
  margin-top: 18px;
}

.flow__group-head {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin-bottom: 10px;
}

.flow__group-day {
  font-size: 16px;
  font-weight: 700;
  color: var(--color-text);
}

.flow__group-date {
  font-size: 13px;
  color: var(--color-text-muted);
}

.flow__row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border-radius: var(--radius-lg);
  background: var(--color-card-bg);
  border: 1px solid var(--titanium-edge);
  box-shadow: var(--titanium-shadow);

  & + & {
    margin-top: 10px;
  }
}

.flow__row-icon {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--ink-50);
  color: var(--color-text-muted);

  svg {
    width: 18px;
    height: 18px;
  }
}

.flow__row-icon--in {
  background: var(--floor-3-tint);
  color: var(--color-status-success);
}

.flow__row-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.flow__row-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text);

  @include ellipsis;
}

.flow__row-sub {
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--color-text-muted);

  @include ellipsis;
}

.flow__row-amount {
  flex: none;
  font-style: normal;
  font-size: 15px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--color-text);
}

.flow__row-amount--in {
  color: var(--color-status-success);
}

.flow__more {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 44px;
  margin-top: 16px;
  border-radius: var(--radius-full);
  background: var(--color-card-bg);
  border: 1px solid var(--titanium-edge);
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text);
}

.flow__partial {
  margin-top: 12px;
  text-align: center;
  font-size: 12px;
  color: var(--color-text-muted);
}
</style>
