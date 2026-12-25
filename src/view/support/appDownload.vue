<template>
  <div class="appdl">
    <div class="appdl__nav">
      <WwBackButton :label="t('common.back')" fallback="/home" />
    </div>

    <WwSectionHead
      :kicker="t('support.app.kicker')"
      :title="t('support.app.title', { brand: brandName })"
      :accent="t('support.app.accent')"
      :sub="t('support.app.sub', { brand: brandName })"
    >
      <template #aside>
        <img class="appdl__head-icon" :src="assets.phone" alt="" aria-hidden="true" />
      </template>
    </WwSectionHead>

    <!-- 摄影卡（夜间大楼，自制 SVG 占位）+ 品牌徽章 + Android chip -->
    <div class="appdl__hero">
      <img class="appdl__hero-img" :src="assets.nightBuilding" alt="" />
      <div class="appdl__badge">
        <img class="appdl__badge-logo" :src="logoSrc" alt="" />
      </div>
      <span class="appdl__platform-chip">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <rect
            x="7"
            y="3.5"
            width="10"
            height="17"
            rx="2.4"
            stroke="currentColor"
            stroke-width="1.6"
          />
          <path d="M10.5 6h3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" />
        </svg>
        {{ t('support.app.android') }}
      </span>
    </div>

    <!-- 下载卡：手机 mock（静态占位，无接口回包版本/大小）+ 下载按钮 + 未配置空态 -->
    <WwCard class="appdl__card" radius="xl">
      <img class="appdl__mock" :src="assets.mock" alt="" aria-hidden="true" />

      <div class="appdl__app">
        <img class="appdl__app-icon" :src="logoSrc" alt="" />
        <div class="appdl__app-info">
          <div class="appdl__app-name">{{ brandName }}</div>
          <!-- 不写版本号/包大小：没有接口返回包信息，写死就会与真实包不一致 -->
          <div class="appdl__app-meta">{{ t('support.app.platform') }}</div>
        </div>
      </div>

      <WwPillButton class="appdl__download" block :disabled="!downloadUrl" @click="openDownload">
        <svg class="appdl__download-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 4.5v10m0 0 4-4m-4 4-4-4"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <path
            d="M5 17.5v1a1.5 1.5 0 0 0 1.5 1.5h11a1.5 1.5 0 0 0 1.5-1.5v-1"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
          />
        </svg>
        {{ t('support.app.download') }}
      </WwPillButton>

      <p class="appdl__note" :class="{ 'appdl__note--muted': !downloadUrl }">
        <svg v-if="downloadUrl" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 3.5 5 6.2v5c0 4.3 2.9 7.6 7 9.3 4.1-1.7 7-5 7-9.3v-5L12 3.5Z"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linejoin="round"
          />
          <path
            d="m9.2 11.8 2 2 3.6-3.8"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        {{ downloadUrl ? t('support.app.safe') : t('support.app.notConfigured') }}
      </p>
    </WwCard>

    <!-- 安装三步（静态） -->
    <WwCard class="appdl__steps" radius="xl">
      <h2 class="appdl__steps-title">{{ t('support.app.stepsTitle') }}</h2>
      <ol class="appdl__step-list">
        <li v-for="(step, index) in steps" :key="index" class="appdl__step">
          <span class="appdl__step-num" :class="`appdl__step-num--${index + 1}`">
            {{ index + 1 }}
          </span>
          <span class="appdl__step-text">{{ step }}</span>
        </li>
      </ol>
    </WwCard>

    <!-- 三个特色卡（静态） -->
    <h2 class="appdl__features-title">{{ t('support.app.featuresTitle') }}</h2>
    <div class="appdl__features">
      <div v-for="feature in features" :key="feature.key" class="appdl__feature">
        <span class="appdl__feature-icon">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              :d="feature.path"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </span>
        <span class="appdl__feature-body">
          <span class="appdl__feature-title">{{ feature.title }}</span>
          <span class="appdl__feature-sub">{{ feature.sub }}</span>
        </span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import WwBackButton from '@/components/base/WwBackButton.vue'
import WwCard from '@/components/base/WwCard.vue'
import WwPillButton from '@/components/base/WwPillButton.vue'
import WwSectionHead from '@/components/base/WwSectionHead.vue'
import { assetUrl } from '@/utils/asset'
import { siteLogoSrc } from '@/utils/siteLogo'
import { appDownloadUrl } from '@/theme/siteConfig'
import { resolveBrandName } from '@/theme/skinContext'

/**
 * App 下载（Get the app，规划书 §4.4.24）。
 *
 * 下载地址取站点配置 `appDownloadUrl`（空串 = 未配置）：
 * - 有地址：按钮可点，`window.open(url, '_blank')`（与 java01-vue 的
 *   `useMineMenu.openAppDownload` 行为一致）；
 * - 空串：按钮禁用 + 空态文案，绝不显示一个点开必坏的入口。
 *
 * 页面**不写版本号与包大小**：没有接口返回包信息，写死就会和真实包不一致
 * （参考站的 `v1.0.0 · ~8 MB` 是它自己写死的）。手机 mock 卡里的信息
 * 只有「平台 = Android」这一个静态事实。
 */
const { t } = useI18n()
const brandName = resolveBrandName()

// TODO-ASSET: 手机 mock 为自制 SVG 占位（support/photo-app-mock）；
// 摄影卡复用 About 的夜间大楼占位（support/photo-building）。
// 采买清单与构图要求见 doc/assets-pending.md。
const assets = {
  phone: assetUrl('profile/icon-phone-3d.svg'),
  nightBuilding: assetUrl('support/photo-building.svg'),
  mock: assetUrl('support/photo-app-mock.svg'),
}

/** 站点 logo 优先，未配置回落皮肤 logo。 */
const logoSrc = computed(() => siteLogoSrc())

/**
 * 下载地址读取一次（站点配置在渲染前已就位，见 bootstrap 的 applyAssetBase）。
 * 空串 = 未配置 → 按钮禁用 + 空态。
 */
const downloadUrl = appDownloadUrl()

const openDownload = () => {
  if (downloadUrl) window.open(downloadUrl, '_blank')
}

const steps = computed(() => [
  t('support.app.step1'),
  t('support.app.step2'),
  t('support.app.step3', { brand: brandName }),
])

const features = computed(() => [
  {
    key: 'fast',
    title: t('support.app.fast'),
    sub: t('support.app.fastSub'),
    path: 'M13.5 4 6.5 13h4.2L10 20l7.2-9.2h-4.3L13.5 4Z',
  },
  {
    key: 'secure',
    title: t('support.app.secure'),
    sub: t('support.app.secureSub'),
    path: 'M12 3.5 5.5 6v5.1c0 4.2 2.8 7.4 6.5 8.9 3.7-1.5 6.5-4.7 6.5-8.9V6L12 3.5Z',
  },
  {
    key: 'access',
    title: t('support.app.access'),
    sub: t('support.app.accessSub'),
    path: 'M5 10.5 12 5l7 5.5M7 10v8.5h10V10',
  },
])
</script>

<style scoped lang="scss">
.appdl {
  min-height: 100vh;
  padding: 16px var(--page-pad) calc(96px + env(safe-area-inset-bottom, 0px));
}

.appdl__nav {
  margin-bottom: 10px;
}

.appdl__head-icon {
  width: 66px;
  height: 66px;
  object-fit: contain;
}

/* ---- 摄影卡 ---- */
.appdl__hero {
  position: relative;
  overflow: hidden;
  margin-top: 18px;
  border-radius: var(--radius-2xl);
  aspect-ratio: 780 / 460;
  background: var(--night-1);
  box-shadow: var(--titanium-shadow);
}

.appdl__hero-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.appdl__badge {
  position: absolute;
  left: 16px;
  bottom: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 52px;
  height: 52px;
  border-radius: 14px;
  background: var(--color-on-media-chip);
  backdrop-filter: blur(8px);
}

.appdl__badge-logo {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  object-fit: contain;
}

.appdl__platform-chip {
  position: absolute;
  left: 78px;
  bottom: 16px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 34px;
  padding: 0 14px;
  border-radius: var(--radius-full);
  background: var(--color-on-media-chip);
  backdrop-filter: blur(8px);
  color: var(--color-primary-foreground);

  @include mono-label;

  svg {
    width: 16px;
    height: 16px;
  }
}

/* ---- 下载卡 ---- */
.appdl__card {
  margin-top: 14px;
  text-align: center;
}

.appdl__mock {
  width: 132px;
  height: auto;
  margin: 0 auto;
}

.appdl__app {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin-top: 14px;
}

.appdl__app-icon {
  width: 48px;
  height: 48px;
  border-radius: 13px;
  object-fit: contain;
  box-shadow: var(--shadow-xs);
}

.appdl__app-info {
  text-align: left;
}

.appdl__app-name {
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--color-text);
}

.appdl__app-meta {
  margin-top: 2px;
  font-size: 13px;
  color: var(--color-text-muted);
}

.appdl__download {
  margin-top: 18px;
}

.appdl__download-icon {
  width: 18px;
  height: 18px;
}

.appdl__note {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  margin-top: 12px;
  font-size: 13px;
  line-height: 1.45;
  color: var(--color-text-muted);

  svg {
    flex: none;
    width: 16px;
    height: 16px;
    color: var(--color-status-success);
  }
}

.appdl__note--muted {
  color: var(--color-status-pending);
}

/* ---- 安装三步 ---- */
.appdl__steps {
  margin-top: 14px;
}

.appdl__steps-title {
  font-size: 17px;
  font-weight: 600;
  color: var(--color-text);
}

.appdl__step-list {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-top: 14px;
}

.appdl__step {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

/* 三个步骤圈用楼层色轮换（与产品 L1–L6 是同一套语义色） */
.appdl__step-num {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  color: var(--color-primary-foreground);
  font-size: 13px;
  font-weight: 600;
}

.appdl__step-num--1 {
  background: var(--floor-1);
}

.appdl__step-num--2 {
  background: var(--floor-4);
}

.appdl__step-num--3 {
  background: var(--floor-3);
}

.appdl__step-text {
  padding-top: 3px;
  font-size: 14px;
  line-height: 1.45;
  color: var(--color-text);
}

/* ---- 特色卡 ---- */
.appdl__features-title {
  @include mono-label;

  margin: 22px 0 10px;
  color: var(--color-text-muted);
}

.appdl__features {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.appdl__feature {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border-radius: var(--radius-lg);
  background: var(--color-card-bg);
  border: 1px solid var(--titanium-edge);
  box-shadow: var(--titanium-shadow);
}

.appdl__feature-icon {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: var(--titanium-2);
  color: var(--color-accent);

  svg {
    width: 22px;
    height: 22px;
  }
}

.appdl__feature-body {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
}

.appdl__feature-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text);
}

.appdl__feature-sub {
  font-size: 13px;
  line-height: 1.4;
  color: var(--color-text-muted);
}
</style>
