<template>
  <div class="checkin">
    <div class="checkin__nav">
      <WwBackButton :label="t('common.back')" fallback="/home" />
    </div>

    <WwSectionHead
      :kicker="t('perks.head.kicker')"
      :title="t('perks.checkIn.title')"
      :accent="t('perks.checkIn.accent')"
      :sub="t('perks.checkIn.sub')"
    >
      <template #aside>
        <!-- TODO-ASSET: 日历 3D 图标（自制 SVG 占位，待替换为渲染图，见 doc/assets-pending.md） -->
        <img class="checkin__head-icon" :src="assets.calendar" alt="" aria-hidden="true" />
      </template>
    </WwSectionHead>

    <!-- 站点没配签到（enabled=false）→ 空态；直达 URL 也不会看到假按钮 -->
    <WwEmpty
      v-if="!loading && !detail.enabled"
      class="checkin__empty"
      tone="green"
      :text="t('perks.checkIn.notEnabled')"
    />

    <template v-else>
      <WwCard class="checkin__card" radius="xl">
        <div class="checkin__label">{{ t('perks.checkIn.today') }}</div>

        <template v-if="loaded">
          <!-- 今日状态大字（已签/未签）+ 奖励额 chip（参考版式的 Daily reward 胶囊） -->
          <div class="checkin__status" :class="{ 'checkin__status--done': detail.isSign }">
            {{ detail.isSign ? t('perks.checkIn.checked') : t('perks.checkIn.notChecked') }}
          </div>
          <span class="checkin__reward-chip">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <rect
                x="5"
                y="10"
                width="14"
                height="9"
                rx="1.6"
                stroke="currentColor"
                stroke-width="1.6"
              />
              <path
                d="M4.5 7h15v3h-15z"
                stroke="currentColor"
                stroke-width="1.6"
                stroke-linejoin="round"
              />
              <path d="M12 7v12" stroke="currentColor" stroke-width="1.6" />
              <path
                d="M12 7c-2-.6-3.2-2-2.6-3.3.6-1.2 2.2-.5 2.6 1.6.4-2.1 2-2.8 2.6-1.6.6 1.3-.6 2.7-2.6 3.3Z"
                stroke="currentColor"
                stroke-width="1.4"
                stroke-linejoin="round"
              />
            </svg>
            {{ t('perks.checkIn.reward', { amount: formatMoney(detail.bonusAmount) }) }}
          </span>
        </template>

        <!-- 加载完成前不渲染状态与金额：那是「还没取到」而不是「真的是 0 / 未签」 -->
        <template v-else>
          <div class="checkin__status-skeleton" aria-hidden="true"></div>
          <div class="checkin__chip-skeleton" aria-hidden="true"></div>
        </template>

        <WwPillButton
          class="checkin__btn"
          block
          :disabled="detail.isSign || !loaded"
          :loading="submitting"
          @click="doCheckIn"
        >
          {{ detail.isSign ? t('perks.checkIn.done') : t('perks.checkIn.checkInNow') }}
        </WwPillButton>
      </WwCard>

      <!-- 说明卡：全部静态文案，不画连续天数 / 月历（后端没有历史数据，§6.5） -->
      <WwCard class="checkin__about" radius="xl">
        <h2 class="checkin__about-title">{{ t('perks.checkIn.aboutTitle') }}</h2>
        <ul class="checkin__about-list">
          <li>{{ t('perks.checkIn.about1') }}</li>
          <li>{{ t('perks.checkIn.about2') }}</li>
          <li>{{ t('perks.checkIn.about3') }}</li>
        </ul>
      </WwCard>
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
  getApiData,
  getSignBonusDetail,
  isApiSuccess,
  mapSignBonusDetail,
  receiveSignBonus,
} from '@/api/mine'
import { useAppStore } from '@/stores/app'
import { useSubmitGuard } from '@/composables/useSubmitGuard'

/**
 * 每日签到（简化版，规划书 §4.4.19）。
 *
 * 只做「今日状态 + 奖励额 + 领取」：接口（getSignBonusDetail）只回
 * `enabled/isSign/bonusAmount`，**没有**连续天数 / 本周 / 月历 / 历史数据
 * （§6.5 登记为「需后端后续支持」），画出来就是假数据。
 *
 * 领取成功 → 本屏 isSign 置位 + `loadPlayerInfo({force:true})`：余额可能显示在
 * 首页/我的，但签到是动钱动作，一律 force（§9-A7）。
 */
const { t } = useI18n()
const appStore = useAppStore()

// TODO-ASSET: 图标是自制 SVG 占位，待替换为渲染图（清单见 doc/assets-pending.md）
const assets = { calendar: assetUrl('home/icon-calendar-check-3d.svg') }

const loading = ref(false)
const loaded = ref(false)
const detail = ref(mapSignBonusDetail())

/** 今日是否已签：决定按钮态（已签置灰）。 */
const isSign = computed(() => detail.value.isSign)

const loadSignDetail = async () => {
  loading.value = true
  try {
    const res = await getSignBonusDetail()
    const data = getApiData(res)
    if (!data) return
    detail.value = mapSignBonusDetail(data)
    loaded.value = true
    // 顺手同步 store 的入口标志（与首页同一份数据，不重复请求）。
    appStore.signEnabled = detail.value.enabled
    appStore.signEnabledLoaded = true
  } catch {
    /* 拦截器已提示；保持 fail-open 的默认值（页面照常可开） */
  } finally {
    loading.value = false
  }
}

const { submitting, submit: doCheckIn } = useSubmitGuard(async () => {
  if (isSign.value) return
  try {
    const res = await receiveSignBonus()
    if (!isApiSuccess(res)) {
      // 失败提示按后端 msg（拦截器已按业务码弹过；这里兜底没有 msg 的形态）。
      showToast(res?.msg || t('perks.checkIn.failed'))
      return
    }
    // 本地置位（等重取回包的间隙按钮已是「已签」），随后 force 刷新余额。
    detail.value = { ...detail.value, isSign: true }
    showToast(t('perks.checkIn.success', { amount: formatMoney(detail.value.bonusAmount) }))
    await appStore.loadPlayerInfo({ force: true })
  } catch {
    // 网络 / 超时：绝不给「签到成功」的假象。
    showToast(t('perks.checkIn.failed'))
  }
})

onMounted(loadSignDetail)
</script>

<style scoped lang="scss">
.checkin {
  min-height: 100vh;
  padding: 16px var(--page-pad) calc(40px + env(safe-area-inset-bottom, 0px));
}

.checkin__nav {
  margin-bottom: 10px;
}

.checkin__head-icon {
  width: 66px;
  height: 66px;
  object-fit: contain;
}

.checkin__empty {
  margin-top: 40px;
}

.checkin__card {
  margin-top: 18px;
  text-align: center;
}

.checkin__label {
  @include mono-label;

  color: var(--color-text-muted);
}

/* 今日状态大字：未签=常规墨色；已签=成功绿，与按钮/徽标同一语义色。 */
.checkin__status {
  margin-top: 16px;
  font-size: 30px;
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: -0.01em;
  color: var(--color-text);
}

.checkin__status--done {
  color: var(--color-status-success);
}

/* 奖励额 chip（参考版式的 Daily reward 胶囊） */
.checkin__reward-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 36px;
  margin-top: 14px;
  padding: 0 16px;
  border-radius: var(--radius-full);
  border: 1px solid var(--color-divider);
  background: var(--color-card-bg);
  font-size: 13.5px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--color-text);

  svg {
    width: 18px;
    height: 18px;
    color: var(--color-accent);
  }
}

.checkin__status-skeleton {
  width: 62%;
  height: 34px;
  margin: 16px auto 0;
  border-radius: var(--radius-sm);
  background: var(--ink-100);
  animation: var(--animate-pulse);
}

.checkin__chip-skeleton {
  width: 46%;
  height: 36px;
  margin: 14px auto 0;
  border-radius: var(--radius-full);
  background: var(--ink-100);
  animation: var(--animate-pulse);
}

.checkin__btn {
  margin-top: 22px;
}

.checkin__about {
  margin-top: 14px;
}

.checkin__about-title {
  font-size: 17px;
  font-weight: 600;
  color: var(--color-text);
}

.checkin__about-list {
  margin-top: 10px;
  padding-left: 18px;
  list-style: disc;
  font-size: 13px;
  line-height: 1.7;
  color: var(--color-text-muted);
}
</style>
