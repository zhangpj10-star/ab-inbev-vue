<template>
  <div class="concierge">
    <div class="concierge__nav">
      <WwBackButton :label="t('common.back')" fallback="/home" />
    </div>

    <!-- 客服台头卡：摄影底（自制 SVG 占位）+ CONCIERGE DESK chip + 标题/说明/服务时间 -->
    <WwCard class="concierge__head" radius="2xl" padding="none">
      <div class="concierge__media">
        <img class="concierge__media-img" :src="assets.desk" alt="" />
        <span class="concierge__media-chip">
          <i class="concierge__media-dot" aria-hidden="true"></i>
          {{ t('support.concierge.chip') }}
        </span>
      </div>

      <div class="concierge__intro">
        <h1 class="concierge__title">{{ t('support.concierge.title') }}</h1>
        <p class="concierge__sub">{{ t('support.concierge.sub') }}</p>
        <div class="concierge__metas">
          <span class="concierge__meta">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="1.75" />
              <path
                d="M12 8v4.2l2.6 2.2"
                stroke="currentColor"
                stroke-width="1.75"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            {{ t('support.concierge.hours') }}
          </span>
          <span class="concierge__meta concierge__meta--green">
            {{ t('support.concierge.reply') }}
          </span>
        </div>
      </div>
    </WwCard>

    <!-- 快捷问题：点进对应页面自己处理（客服这里只负责带路，不做聊天） -->
    <section class="concierge__section">
      <h2 class="concierge__section-title">{{ t('support.concierge.quickTitle') }}</h2>
      <div class="concierge__quick">
        <button
          v-for="question in quickQuestions"
          :key="question.key"
          type="button"
          class="concierge__quick-chip"
          @click="router.push(question.to)"
        >
          <svg class="concierge__quick-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="12" r="8.25" stroke="currentColor" stroke-width="1.6" />
            <path
              d="M9.9 10.2a2.1 2.1 0 1 1 2.6 2.5v1.1"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
            />
            <circle cx="12.4" cy="16.3" r="0.9" fill="currentColor" />
          </svg>
          {{ question.label }}
        </button>
      </div>
    </section>

    <!-- 客服渠道列表（getCustomerServiceList）：空配置给空态 + 找回密码引导 -->
    <section class="concierge__section">
      <h2 class="concierge__section-title">{{ t('support.concierge.channelsTitle') }}</h2>

      <HomeCustomerServiceList
        v-if="customerServiceList.length"
        :items="customerServiceList"
        :divider="false"
        @open="openCustomerServiceLink"
      />

      <template v-else-if="loaded">
        <WwEmpty
          tone="teal"
          :text="t('support.concierge.empty')"
          :action-text="t('support.concierge.emptyAction')"
          @action="router.push('/forgot-password')"
        />
      </template>

      <!-- 加载中：给三行骨架，避免空态一闪（loaded 之前不渲染空态） -->
      <div v-else class="concierge__skeleton" aria-hidden="true">
        <div v-for="n in 3" :key="n" class="concierge__skeleton-row"></div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import WwBackButton from '@/components/base/WwBackButton.vue'
import WwCard from '@/components/base/WwCard.vue'
import WwEmpty from '@/components/base/WwEmpty.vue'
import HomeCustomerServiceList from '@/components/home/HomeCustomerServiceList.vue'
import { assetUrl } from '@/utils/asset'
import { useCustomerService } from '@/composables/useCustomerService'

/**
 * 客服页（Concierge，规划书 §4.4.21）。
 *
 * 参考站的「聊天窗」是假 UI（后端没有会话接口），本期把它替换为
 * **渠道入口列表 + 快捷问题**：快捷问题直接带到能自助处理的页面，
 * 渠道列表打开后台配置的客服链接（Telegram / WhatsApp / 人工等）。
 * 列表为空（后台没配）时给空态 + 找回密码引导 —— 找回密码也走客服。
 *
 * 数据：`getCustomerServiceList`（站点级、1 分钟缓存）；页面不做
 * keep-alive，每次进入 mount，一分钟内重复打开命中接口缓存。
 * 公告弹窗的客服块与这里的映射/过滤共用 `utils/customerService`（§9-E1）。
 */
const router = useRouter()
const { t } = useI18n()

// TODO-ASSET: 客服台摄影图为自制 SVG 占位（support/photo-desk）；
// 待替换为实拍，采买清单见 doc/assets-pending.md。
const assets = { desk: assetUrl('support/photo-desk.svg') }

const { customerServiceList, loaded, loadCustomerService, openCustomerServiceLink } =
  useCustomerService()

/** 快捷问题（文案与去向固定，规划书 §4.4.21）。 */
const quickQuestions = computed(() => [
  { key: 'topup', label: t('support.concierge.q1'), to: '/recharge-appeal' },
  { key: 'cashout', label: t('support.concierge.q2'), to: '/withdraw-history' },
  { key: 'commission', label: t('support.concierge.q3'), to: '/team' },
])

onMounted(loadCustomerService)
</script>

<style scoped lang="scss">
.concierge {
  min-height: 100vh;
  /* 底部留出 FAB 的高度（FAB 固定在 bottom 100px、高 56px，见 WwFab）：
     96px 时最后一条渠道行的右侧会落在气泡下面（「Agent」徽标被压住）。 */
  padding: 16px var(--page-pad) calc(168px + env(safe-area-inset-bottom, 0px));
}

.concierge__nav {
  margin-bottom: 12px;
}

/* ---- 头卡 ---- */
.concierge__head {
  overflow: hidden;
}

.concierge__media {
  position: relative;
  aspect-ratio: 780 / 360;
  background: var(--titanium-3);
}

.concierge__media-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.concierge__media-chip {
  position: absolute;
  left: 16px;
  bottom: 14px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 32px;
  padding: 0 14px;
  border-radius: var(--radius-full);
  background: var(--color-on-media-chip);
  backdrop-filter: blur(6px);
  color: var(--color-primary-foreground);

  @include mono-label;

  font-size: 11px;
}

.concierge__media-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--floor-3);
  /* 光晕用同一枚楼层色的 tint（原来写死 rgb(95 145 96 / .25)）。 */
  box-shadow: 0 0 0 3px var(--floor-3-tint);
}

.concierge__intro {
  padding: 16px 18px 18px;
}

.concierge__title {
  font-size: 22px;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--color-text);
}

.concierge__sub {
  margin-top: 8px;
  font-size: 14px;
  line-height: 1.55;
  color: var(--color-text-muted);
}

.concierge__metas {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
}

.concierge__meta {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 30px;
  padding: 0 12px;
  border-radius: var(--radius-full);
  background: var(--titanium-2);
  font-size: 12.5px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--color-text);

  svg {
    width: 15px;
    height: 15px;
    color: var(--color-text-muted);
  }
}

.concierge__meta--green {
  background: var(--floor-3-tint);
  color: var(--color-status-success);
}

/* ---- 区块 ---- */
.concierge__section {
  margin-top: 22px;
}

.concierge__section-title {
  @include mono-label;

  margin-bottom: 10px;
  color: var(--color-text-muted);
}

/* ---- 快捷问题 ---- */
.concierge__quick {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.concierge__quick-chip {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  min-height: 44px;
  padding: 0 14px;
  border-radius: var(--radius-full);
  border: 1px solid var(--color-divider);
  background: var(--color-card-bg);
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text);
  text-align: left;
  transition: transform var(--duration-fast) var(--ease-out-quart);

  &:active {
    transform: scale(0.99);
  }
}

.concierge__quick-icon {
  flex: none;
  width: 18px;
  height: 18px;
  color: var(--color-accent);
}

/* ---- 加载骨架 ---- */
.concierge__skeleton {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.concierge__skeleton-row {
  height: 48px;
  border-radius: var(--radius-sm);
  background: var(--ink-100);
  animation: var(--animate-pulse);
}
</style>
