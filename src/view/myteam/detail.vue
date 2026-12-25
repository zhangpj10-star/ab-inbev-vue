<template>
  <div class="team-detail">
    <div class="team-detail__nav">
      <WwBackButton :label="t('common.back')" fallback="/team" />
    </div>

    <WwSectionHead
      :title="t('team.detail.title')"
      :accent="t('team.detail.accent')"
      :sub="t('team.detail.sub')"
    />

    <!-- L1/L2/L3 分段：每段带该层人数与佣金（queryMyTeamDetail 的回包统计字段） -->
    <div class="team-detail__tabs" role="tablist">
      <button
        v-for="tab in levelTabs"
        :key="tab.level"
        type="button"
        role="tab"
        class="team-detail__tab"
        :class="{ 'team-detail__tab--active': activeLevel === tab.level }"
        :aria-selected="activeLevel === tab.level"
        @click="selectLevel(tab.level)"
      >
        <span class="team-detail__tab-level">
          <i class="team-detail__dot" :class="`team-detail__dot--l${tab.level}`"></i>
          {{ t('team.rates.levelLabel', { level: tab.level }) }}
        </span>
        <strong>{{ t('team.detail.memberCount', { count: tab.count }) }}</strong>
        <em>{{ formatMoney(tab.amount) }}</em>
      </button>
    </div>

    <!--
      明细列表：`:key` 随层级变 —— 切换分段时整列表重挂，分页游标从第一页重新取
      （RefreshLoadList 的页码由已加载条数推出，复用实例会把新层的第 N 页接在旧层后面）。
    -->
    <RefreshLoadList
      :key="activeLevel"
      class="team-detail__list"
      :fetch-data="fetchTeamList"
      item-key="id"
    >
      <template #default="{ item }">
        <article class="member">
          <span class="member__avatar" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="8.4" r="3.4" stroke="currentColor" stroke-width="1.75" />
              <path
                d="M5.5 19.4c1-3.1 3.5-4.8 6.5-4.8s5.5 1.7 6.5 4.8"
                stroke="currentColor"
                stroke-width="1.75"
                stroke-linecap="round"
              />
            </svg>
          </span>

          <span class="member__main">
            <!-- 手机号是纯展示层的中间打码（§4.4.9）：917****567 -->
            <span class="member__phone">{{ maskPhoneNumber(item.phoneNumber) }}</span>
            <!-- 注册时间用后端按站点时区渲染好的墙上时间串，直接显示、禁止二次换算（§9-C4） -->
            <span class="member__time">{{ item.createTime }}</span>
          </span>

          <span class="member__amount">
            <span>{{ t('team.detail.rechargeAmount') }}</span>
            <strong>{{ formatMoney(item.rechargeAmount) }}</strong>
          </span>
        </article>
      </template>

      <template #empty>
        <WwEmpty tone="green" :text="t('team.detail.empty')" />
      </template>
    </RefreshLoadList>
  </div>
</template>

<script setup>
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import WwBackButton from '@/components/base/WwBackButton.vue'
import WwSectionHead from '@/components/base/WwSectionHead.vue'
import WwEmpty from '@/components/base/WwEmpty.vue'
import RefreshLoadList from '@/components/base/RefreshLoadList.vue'
import { formatMoney } from '@/utils/tenant'
import { maskPhoneNumber } from '@/utils/myteam'
import { getApiData, mapTeamDetailStats, mapTeamMember, queryMyTeamDetail } from '@/api/myteam'

/**
 * 团队明细（规划书 §4.4.9、路由 `/team/detail?layer=`）。
 *
 * - 层级从 URL 的 `?layer=` 取（与接口参数同名），切分段写回地址栏：刷新后
 *   还停在刚看的这一层；
 * - 每层标签上的人数和佣金来自 `queryMyTeamDetail` 的回包统计字段
 *   （nextLevel/secondLevel/thirdLevel 的人数与对应佣金），每次翻页顺带更新；
 * - 明细行：手机号中间打码、充值额、注册时间（后端已渲染，直接显示）。
 */
const route = useRoute()
const router = useRouter()
const { t } = useI18n()

/**
 * 初始层级来自团队页的 `?layer=`；没带或越界（含手改地址栏）回到一级。
 *
 * @returns {number} 1~3 之间的初始层级
 */
const initialLevel = () => {
  const level = Number(route.query.layer)
  return Number.isInteger(level) && level >= 1 && level <= 3 ? level : 1
}

const activeLevel = ref(initialLevel())
const stats = reactive(mapTeamDetailStats())

const levelTabs = computed(() => [
  { level: 1, count: stats.nextLevel, amount: stats.nextAmount },
  { level: 2, count: stats.secondLevel, amount: stats.secondAmount },
  { level: 3, count: stats.thirdLevel, amount: stats.thirdAmount },
])

/**
 * 拉某一页的下线列表（RefreshLoadList 的 fetchData 约定）。
 *
 * @param {{pageNum: number, pageSize: number}} params 分页参数
 * @returns {Promise<{list: Array<object>}>} 映射后的列表
 */
const fetchTeamList = async ({ pageNum, pageSize }) => {
  const res = await queryMyTeamDetail({ layer: activeLevel.value, pageNum, pageSize })
  const data = getApiData(res, {})
  Object.assign(stats, mapTeamDetailStats(data))
  const teamList = data.teamList ?? {}
  return {
    list: (teamList.list ?? []).map(mapTeamMember),
    total: teamList.total ?? 0,
    totalPages: teamList.totalPages ?? 0,
  }
}

const selectLevel = (level) => {
  if (activeLevel.value === level) return
  activeLevel.value = level
  // 层级写进地址栏：刷新后还停在刚看的这一层（replace，不往历史里塞分段动作）。
  router.replace({ query: { ...route.query, layer: String(level) } })
}
</script>

<style scoped lang="scss">
.team-detail {
  min-height: 100vh;
  padding: 16px var(--page-pad) calc(96px + env(safe-area-inset-bottom, 0px));
}

.team-detail__nav {
  margin-bottom: 10px;
}

/* ---- L1/L2/L3 分段 ---- */
.team-detail__tabs {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-top: 18px;
}

.team-detail__tab {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 12px;
  border-radius: var(--radius-md);
  background: var(--ink-100);
  border: 1px solid transparent;
  text-align: left;
  transition:
    background var(--duration-fast) var(--ease-standard),
    border-color var(--duration-fast) var(--ease-standard);
}

.team-detail__tab-level {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  color: var(--color-text-muted);
}

.team-detail__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.team-detail__dot--l1 {
  background: var(--floor-1);
}

.team-detail__dot--l2 {
  background: var(--floor-2);
}

.team-detail__dot--l3 {
  background: var(--floor-3);
}

.team-detail__tab strong {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text);
  white-space: nowrap;
}

.team-detail__tab em {
  font-style: normal;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: var(--color-text-muted);
  white-space: nowrap;
}

.team-detail__tab--active {
  background: var(--color-card-bg);
  border-color: var(--color-primary);
}

.team-detail__tab--active strong {
  color: var(--color-primary);
}

.team-detail__list {
  margin-top: 14px;
}

/* ---- 成员行 ---- */
.member {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border-radius: var(--radius-lg);
  background: var(--color-card-bg);
  border: 1px solid var(--titanium-edge);
  box-shadow: var(--titanium-shadow);

  & + & {
    margin-top: 12px;
  }
}

.member__avatar {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  background: var(--floor-3-tint);
  color: var(--floor-3-ink);

  svg {
    width: 24px;
    height: 24px;
  }
}

.member__main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.member__phone {
  font-size: 15px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;

  @include ellipsis;

  color: var(--color-text);
}

.member__time {
  font-size: 12px;

  @include ellipsis;

  color: var(--color-text-muted);
}

.member__amount {
  flex: none;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  padding-left: 8px;

  span {
    font-size: 11px;
    color: var(--color-text-muted);
    white-space: nowrap;
  }

  strong {
    font-size: 15px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: var(--color-text);
    white-space: nowrap;
  }
}
</style>
