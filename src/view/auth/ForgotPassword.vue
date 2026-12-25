<template>
  <div class="forgot">
    <button class="forgot__back" type="button" :aria-label="t('common.back')" @click="goBack">
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="m14.5 6.5-5.5 5.5 5.5 5.5"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>

    <!-- 客服台 hero 卡（M1 为自制占位图）：chip + 服务时间 -->
    <div class="forgot__hero">
      <img class="forgot__hero-img" :src="heroSrc" alt="" />
      <span class="forgot__hero-chip">
        <i class="forgot__hero-dot" aria-hidden="true"></i>
        {{ t('login.forgot.chip') }}
      </span>
      <span class="forgot__hours">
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
        {{ t('login.forgot.serviceHours') }}
      </span>
    </div>

    <WwSectionHead
      class="forgot__head"
      :title="t('login.forgot.title')"
      :accent="t('login.forgot.titleAccent')"
      :sub="t('login.forgot.subtitle')"
    />

    <WwCard class="forgot__card" radius="xl" padding="md">
      <div class="forgot__kicker">{{ t('login.forgot.howItWorks') }}</div>
      <ol class="forgot__steps">
        <li v-for="(step, index) in steps" :key="index" class="forgot__step">
          <span class="forgot__step-num">{{ index + 1 }}</span>
          <span class="forgot__step-text">{{ step }}</span>
        </li>
      </ol>
    </WwCard>

    <div class="forgot__actions">
      <WwPillButton block @click="goConcierge">{{ t('login.forgot.contactSupport') }}</WwPillButton>
      <WwPillButton block variant="secondary" @click="goLogin">
        <svg class="forgot__action-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M19 12H5m6-6-6 6 6 6"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        {{ t('login.forgot.backToLogin') }}
      </WwPillButton>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import WwCard from '@/components/base/WwCard.vue'
import WwPillButton from '@/components/base/WwPillButton.vue'
import WwSectionHead from '@/components/base/WwSectionHead.vue'
import { assetUrl } from '@/utils/asset'

/**
 * 忘记密码（静态引导页，规划书 §4.4.3）。
 *
 * 后端没有重置密码的接口，这里**零接口**：只说明处理流程并引导到客服
 * （`/concierge`，M5 已落地为客服渠道列表页；后端也没有验证码，禁止写一个
 * 假的「发送验证码」表单）。
 */
const router = useRouter()
const { t } = useI18n()

// TODO-ASSET: hero 前台图为自制 SVG 占位，待替换为摄影图（清单见 doc/assets-pending.md）
const heroSrc = assetUrl('auth/photo-hero-desk.svg')

const steps = computed(() => [
  t('login.forgot.step1'),
  t('login.forgot.step2'),
  t('login.forgot.step3'),
])

const goBack = () => {
  if (window.history.length > 1) router.back()
  else router.push('/login')
}

const goLogin = () => {
  router.push('/login')
}

/** 客服页（M5 已落地）：展示后台配置的渠道列表 + 快捷问题入口。 */
const goConcierge = () => {
  router.push('/concierge')
}
</script>

<style scoped lang="scss">
.forgot {
  min-height: 100vh;
  padding: 10px 12px 28px;
  background: var(--color-page-bg);
}

.forgot__back {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  margin-bottom: 10px;
  border-radius: 50%;
  background: var(--color-card-bg);
  color: var(--color-text);
  box-shadow: var(--shadow-xs);

  svg {
    width: 22px;
    height: 22px;
  }
}

.forgot__hero {
  position: relative;
  overflow: hidden;
  border-radius: var(--radius-2xl);
  height: 232px;
  background: var(--titanium-3);
  box-shadow: var(--titanium-shadow);
}

.forgot__hero-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.forgot__hero-chip {
  position: absolute;
  top: 16px;
  left: 16px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 30px;
  padding: 0 14px;
  border-radius: var(--radius-full);
  background: var(--color-on-media-chip);
  backdrop-filter: blur(6px);
  color: var(--color-primary-foreground);

  @include mono-label;

  font-size: 11px;
}

.forgot__hero-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--brand-yellow);
}

.forgot__hours {
  position: absolute;
  left: 20px;
  bottom: 18px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  color: var(--color-on-media-dim);

  @include mono-label;

  letter-spacing: 0.14em;

  svg {
    width: 18px;
    height: 18px;
  }
}

.forgot__head {
  margin: 20px 2px 0;
}

.forgot__card {
  margin-top: 18px;
}

.forgot__kicker {
  @include mono-label;

  color: var(--color-text-muted);
}

.forgot__steps {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-top: 14px;
}

.forgot__step {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.forgot__step-num {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--color-primary);
  color: var(--color-primary-foreground);
  font-size: 13px;
  font-weight: 600;
}

.forgot__step-text {
  padding-top: 3px;
  font-size: 15px;
  line-height: 1.4;
  color: var(--color-text);
}

.forgot__actions {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 24px 6px 0;
}

.forgot__action-icon {
  width: 18px;
  height: 18px;
}
</style>
