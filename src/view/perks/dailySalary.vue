<template>
  <div class="salary">
    <div class="salary__nav">
      <WwBackButton :label="t('common.back')" fallback="/home" />
    </div>

    <WwSectionHead
      :kicker="t('perks.head.kicker')"
      :title="t('perks.salary.title')"
      :accent="t('perks.salary.accent')"
      :sub="t('perks.salary.sub')"
    >
      <template #aside>
        <!-- TODO-ASSET: 金币 3D 图标（自制 SVG 占位，待替换为渲染图，见 doc/assets-pending.md） -->
        <img class="salary__head-icon" :src="assets.coins" alt="" aria-hidden="true" />
      </template>
    </WwSectionHead>

    <!-- 站点没配日薪（enabled=false）→ 空态：入口已藏时直达 URL，页面可开但不给假按钮 -->
    <WwEmpty
      v-if="!loading && !info.enabled"
      class="salary__empty"
      tone="orange"
      :text="t('perks.salary.notEnabled')"
    />

    <template v-else>
      <!-- 等级卡：当前等级 + 日薪 + 到下一级的距离 + 领取 -->
      <WwCard class="salary__card" radius="xl">
        <div class="salary__card-top">
          <span class="salary__level">
            <span class="salary__level-label">{{ t('perks.salary.levelLabel') }}</span>
            <strong v-if="loaded" class="salary__level-value">
              {{ t('perks.salary.level', { level: info.level }) }}
            </strong>
            <span v-else class="salary__level-skeleton" aria-hidden="true"></span>
          </span>
          <span
            v-if="loaded"
            class="salary__claim-chip"
            :class="{ 'salary__claim-chip--done': info.claimStatus === 1 }"
          >
            {{ info.claimStatus === 1 ? t('perks.salary.claimDone') : t('perks.salary.claimNow') }}
          </span>
        </div>

        <div class="salary__main-label">{{ t('perks.salary.dailySalary') }}</div>
        <!-- 加载完成前不显示 0.00：那是「还没取到」而不是「真的是 0」 -->
        <div v-if="loaded" class="salary__main-amount">{{ formatMoney(info.dailySalary) }}</div>
        <div v-else class="salary__amount-skeleton" aria-hidden="true"></div>

        <!-- nextLevel/nextLevelInvestment 有值时显示「还差 ৳X 升到 Lv.N」；没有下一档就不显示 -->
        <div v-if="loaded && info.nextLevel != null" class="salary__next">
          {{
            t('perks.salary.nextLevel', {
              amount: formatMoney(info.nextLevelInvestment),
              level: info.nextLevel,
            })
          }}
        </div>

        <WwPillButton
          class="salary__claim-btn"
          block
          :disabled="info.claimStatus === 1 || !loaded"
          :loading="submitting"
          @click="doClaim"
        >
          {{ info.claimStatus === 1 ? t('perks.salary.claimDone') : t('perks.salary.claimNow') }}
        </WwPillButton>

        <div v-if="loaded && info.claimStatus === 1 && info.claimTime" class="salary__claim-time">
          {{ t('perks.salary.claimTime', { time: info.claimTime }) }}
        </div>
      </WwCard>

      <template v-if="loaded">
        <!-- 投资卡：本人累计 / 一级下级 / 今日投资 / 累计收益 -->
        <div class="salary__invest">
          <div v-for="cell in investCells" :key="cell.key" class="salary__invest-cell">
            <span class="salary__invest-label">{{ cell.label }}</span>
            <em class="salary__invest-value">{{ cell.value }}</em>
          </div>
        </div>

        <!-- 等级阶梯（levelList）：当前档高亮；金额与门槛都来自接口 -->
        <WwCard v-if="levelItems.length" class="salary__levels" radius="xl">
          <h2 class="salary__section-title">{{ t('perks.salary.levelsTitle') }}</h2>
          <div
            v-for="item in levelItems"
            :key="item.level"
            class="salary__level-row"
            :class="{ 'salary__level-row--current': item.isCurrent }"
          >
            <div class="salary__level-main">
              <div class="salary__level-name">
                {{ item.name }}
                <span v-if="item.isCurrent" class="salary__current-tag">
                  {{ t('perks.salary.current') }}
                </span>
              </div>
              <div class="salary__level-threshold">{{ item.thresholdText }}</div>
            </div>
            <div class="salary__level-salary">{{ formatMoney(item.dailySalary) }}</div>
          </div>
        </WwCard>

        <!-- 今日投资明细（getDailySalaryDetailList，按产品） -->
        <WwCard class="salary__details" radius="xl">
          <h2 class="salary__section-title">{{ t('perks.salary.detailsTitle') }}</h2>

          <WwEmpty v-if="!detailList.length" tone="teal" :text="t('perks.salary.detailsEmpty')" />

          <template v-else>
            <div v-for="item in detailList" :key="item.productName" class="salary__detail-row">
              <div class="salary__detail-main">
                <div class="salary__detail-name">{{ item.productName }}</div>
                <div class="salary__detail-count">
                  {{ t('perks.salary.detailsCount', { count: item.investCount }) }}
                </div>
              </div>
              <div class="salary__detail-amounts">
                <div>
                  {{ t('perks.salary.detailsInvest', { amount: formatMoney(item.investAmount) }) }}
                </div>
                <div>
                  {{
                    t('perks.salary.detailsEarnings', { amount: formatMoney(item.earningsAmount) })
                  }}
                </div>
              </div>
            </div>

            <div class="salary__details-total">
              <div>
                {{ t('perks.salary.detailsTotalInvest') }}: {{ formatMoney(totals.invest) }}
              </div>
              <div>
                {{ t('perks.salary.detailsTotalEarnings') }}: {{ formatMoney(totals.earnings) }}
              </div>
            </div>
          </template>
        </WwCard>
      </template>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { showToast } from 'vant'
import WwBackButton from '@/components/base/WwBackButton.vue'
import WwSectionHead from '@/components/base/WwSectionHead.vue'
import WwCard from '@/components/base/WwCard.vue'
import WwEmpty from '@/components/base/WwEmpty.vue'
import WwPillButton from '@/components/base/WwPillButton.vue'
import { assetUrl } from '@/utils/asset'
import { formatMoney } from '@/utils/tenant'
import {
  claimDailySalary,
  getApiData,
  getDailySalaryDetailList,
  getDailySalaryInfo,
  isApiSuccess,
  mapDailySalaryDetail,
  mapDailySalaryInfo,
} from '@/api/mine'
import { useAppStore } from '@/stores/app'
import { useSubmitGuard } from '@/composables/useSubmitGuard'

/**
 * 日薪（参考站没有、我们保留的差异化功能，规划书 §4.4.20）。
 *
 * 页面结构按 skinSix 设计语汇重绘（章节头 + 卡片）；**接口与字段逐条对齐
 * api/mine.js，不新增字段**：
 * - `getDailySalaryInfo`：enabled / level / totalInvestment / subordinateInvestment /
 *   dailySalary / nextLevel / nextLevelInvestment / claimStatus / claimTime /
 *   dailyInvestment / totalEarnings / levelList；
 * - `claimDailySalary` 成功 → 重取详情 + `loadPlayerInfo({force:true})`（§9-A7）；
 * - `getDailySalaryDetailList`：今日投资按产品的明细。
 *
 * `enabled=false` → 空态（入口显隐的 store 标志同步更新，直达 URL 也能校正）。
 */
const { t } = useI18n()
const appStore = useAppStore()

// TODO-ASSET: 图标是自制 SVG 占位，待替换为渲染图（清单见 doc/assets-pending.md）
const assets = { coins: assetUrl('team/icon-coins-3d.svg') }

const loading = ref(false)
const loaded = ref(false)
const info = ref(mapDailySalaryInfo())
const detailList = ref([])

/** 投资卡四格（数字全部来自 getDailySalaryInfo）。 */
const investCells = computed(() => [
  {
    key: 'total',
    label: t('perks.salary.totalInvestment'),
    value: formatMoney(info.value.totalInvestment),
  },
  {
    key: 'subordinate',
    label: t('perks.salary.subordinateInvestment'),
    value: formatMoney(info.value.subordinateInvestment),
  },
  {
    key: 'daily',
    label: t('perks.salary.todayInvestment'),
    value: formatMoney(info.value.dailyInvestment),
  },
  {
    key: 'earnings',
    label: t('perks.salary.totalEarnings'),
    value: formatMoney(info.value.totalEarnings),
  },
])

/**
 * 等级阶梯：按 level 排序，当前档高亮。
 *
 * 门槛金额取 `totalInvestment`（评档基数 = 一级下级累计投资，与卡片上
 * 「Level 1 team investment」同一个口径）；`levelName` 是运营配的名字，
 * 空串回落 Lv.N。
 */
const levelItems = computed(() =>
  (info.value.levelList || [])
    .map((item) => {
      const level = Number(item.level ?? 0)
      const investment = String(item.totalInvestment ?? '0')
      return {
        level,
        name: String(item.levelName ?? '').trim() || t('perks.salary.level', { level }),
        dailySalary: String(item.dailySalary ?? '0'),
        isCurrent: level === Number(info.value.level),
        thresholdText: t('perks.salary.levelThreshold', { amount: formatMoney(investment) }),
      }
    })
    .sort((a, b) => a.level - b.level),
)

/** 今日明细的合计行（对已加载明细求和，口径写在文案里）。 */
const totals = computed(() => {
  let invest = 0
  let earnings = 0
  for (const item of detailList.value) {
    invest += Number(item.investAmount ?? 0)
    earnings += Number(item.earningsAmount ?? 0)
  }
  return { invest: invest.toFixed(2), earnings: earnings.toFixed(2) }
})

/** 拉取日薪信息与今日投资明细（两者都是会员维度，不缓存）。 */
const loadDailySalary = async () => {
  loading.value = true
  try {
    const [infoRes, detailRes] = await Promise.all([
      getDailySalaryInfo(),
      getDailySalaryDetailList(),
    ])
    const infoData = getApiData(infoRes)
    if (infoData) {
      info.value = mapDailySalaryInfo(infoData)
      // 同步 store 的入口标志（「我的」菜单/首页日薪卡读它）。
      appStore.dailySalaryEnabled = info.value.enabled
      appStore.dailySalaryEnabledLoaded = true
    }
    const detailData = getApiData(detailRes)
    if (detailData) {
      detailList.value = (Array.isArray(detailData.detailList) ? detailData.detailList : []).map(
        mapDailySalaryDetail,
      )
    }
    loaded.value = true
  } catch {
    /* 拦截器已提示；保持 fail-open 的默认值（页面照常可开） */
  } finally {
    loading.value = false
  }
}

const { submitting, submit: doClaim } = useSubmitGuard(async () => {
  if (info.value.claimStatus === 1) return
  try {
    const res = await claimDailySalary()
    if (!isApiSuccess(res)) {
      // 失败提示按后端 msg（拦截器已按业务码弹过；这里兜底没有 msg 的形态）。
      showToast(res?.msg || t('perks.salary.failed'))
      return
    }
    showToast(t('perks.salary.success'))
    // 领取后：重取详情（状态/时间/明细）+ force 刷新余额。
    await Promise.all([loadDailySalary(), appStore.loadPlayerInfo({ force: true })])
  } catch {
    // 网络 / 超时：绝不给「已领取」的假象。
    showToast(t('perks.salary.failed'))
  }
})

onMounted(loadDailySalary)
</script>

<style scoped lang="scss">
.salary {
  min-height: 100vh;
  padding: 16px var(--page-pad) calc(40px + env(safe-area-inset-bottom, 0px));
}

.salary__nav {
  margin-bottom: 10px;
}

.salary__head-icon {
  width: 66px;
  height: 66px;
  object-fit: contain;
}

.salary__empty {
  margin-top: 40px;
}

.salary__card {
  margin-top: 18px;
}

.salary__card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.salary__level {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.salary__level-label {
  font-size: 13px;
  color: var(--color-text-muted);
}

.salary__level-value {
  padding: 4px 12px;
  border-radius: var(--radius-full);
  background: var(--color-primary);
  color: var(--color-primary-foreground);
  font-size: 14px;
  font-weight: 600;
}

.salary__level-skeleton {
  width: 56px;
  height: 26px;
  border-radius: var(--radius-full);
  background: var(--ink-100);
  animation: var(--animate-pulse);
}

.salary__claim-chip {
  display: inline-flex;
  align-items: center;
  height: 26px;
  padding: 0 12px;
  border-radius: var(--radius-full);
  background: var(--titanium-3);
  font-size: 12px;
  font-weight: 600;
  color: var(--color-text-muted);
  white-space: nowrap;
}

.salary__claim-chip--done {
  background: var(--floor-3-tint);
  color: var(--color-status-success);
}

.salary__main-label {
  margin-top: 16px;
  font-size: 13px;
  color: var(--color-text-muted);
}

.salary__main-amount {
  margin-top: 4px;
  font-size: 38px;
  font-weight: 600;
  line-height: 1.1;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  color: var(--color-text);
}

.salary__amount-skeleton {
  width: 58%;
  height: 40px;
  margin-top: 6px;
  border-radius: var(--radius-sm);
  background: var(--ink-100);
  animation: var(--animate-pulse);
}

.salary__next {
  margin-top: 10px;
  font-size: 13px;
  color: var(--color-text-muted);
}

.salary__claim-btn {
  margin-top: 18px;
}

.salary__claim-time {
  margin-top: 10px;
  text-align: center;
  font-size: 12px;
  color: var(--color-text-muted);
}

/* ---- 投资卡 ---- */
.salary__invest {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-top: 14px;
}

.salary__invest-cell {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 16px;
  border-radius: var(--radius-lg);
  background: var(--color-card-bg);
  border: 1px solid var(--titanium-edge);
  box-shadow: var(--titanium-shadow);
}

.salary__invest-label {
  font-size: 12.5px;
  line-height: 1.4;
  color: var(--color-text-muted);
}

.salary__invest-value {
  font-style: normal;
  font-size: 18px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--color-text);
}

/* ---- 等级阶梯 ---- */
.salary__levels {
  margin-top: 14px;
}

.salary__section-title {
  font-size: 17px;
  font-weight: 600;
  color: var(--color-text);
}

.salary__level-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 10px;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
}

.salary__level-row--current {
  background: var(--color-accent-50);
}

.salary__level-main {
  min-width: 0;
}

.salary__level-name {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text);
}

.salary__current-tag {
  padding: 2px 8px;
  border-radius: var(--radius-full);
  background: var(--color-accent-surface);
  color: var(--color-accent-dark);
  font-size: 11px;
  font-weight: 600;
}

.salary__level-threshold {
  margin-top: 4px;
  font-size: 12px;
  color: var(--color-text-muted);
}

.salary__level-salary {
  flex: none;
  font-size: 14px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--color-text);
  white-space: nowrap;
}

/* ---- 今日投资明细 ---- */
.salary__details {
  margin-top: 14px;
}

.salary__detail-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-top: 12px;
}

.salary__detail-main {
  min-width: 0;
}

.salary__detail-name {
  font-size: 14px;
  font-weight: 600;

  @include ellipsis;

  color: var(--color-text);
}

.salary__detail-count {
  margin-top: 4px;
  font-size: 12px;
  color: var(--color-text-muted);
}

.salary__detail-amounts {
  flex: none;
  text-align: right;
  font-size: 12.5px;
  line-height: 1.6;
  color: var(--color-text-muted);
}

.salary__details-total {
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px dashed var(--color-divider);
  font-size: 13px;
  font-weight: 600;
  line-height: 1.7;
  color: var(--color-text);
}
</style>
