<template>
  <div class="about">
    <div class="about__nav">
      <WwBackButton :label="t('common.back')" fallback="/home" />
    </div>

    <WwSectionHead
      :kicker="t('support.about.kicker')"
      :title="t('support.about.title')"
      :accent="t('support.about.accent')"
      :sub="t('support.about.sub', { brand: brandName })"
    >
      <template #aside>
        <img class="about__head-icon" :src="assets.building" alt="" aria-hidden="true" />
      </template>
    </WwSectionHead>

    <!-- 摄影卡（夜间大楼，自制 SVG 占位）+ 左下角品牌徽章 -->
    <div class="about__hero">
      <img class="about__hero-img" :src="assets.nightBuilding" alt="" />
      <div class="about__badge">
        <img class="about__badge-logo" :src="logoSrc" alt="" />
        <span class="about__badge-name">{{ brandName }}</span>
      </div>
    </div>

    <!-- 富文本卡：queryRuleDescription(classify=4)，v-html 前已过 sanitizeHtml（§9-D1） -->
    <WwCard class="about__card" radius="xl">
      <div v-if="contentHtml" class="ww-richtext" v-html="contentHtml"></div>
      <p v-else-if="loaded" class="about__placeholder">{{ t('support.about.empty') }}</p>
      <div v-else class="about__skeleton" aria-hidden="true">
        <div v-for="n in 3" :key="n" class="about__skeleton-line"></div>
      </div>
    </WwCard>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import WwBackButton from '@/components/base/WwBackButton.vue'
import WwCard from '@/components/base/WwCard.vue'
import WwSectionHead from '@/components/base/WwSectionHead.vue'
import { assetUrl } from '@/utils/asset'
import { siteLogoSrc } from '@/utils/siteLogo'
import { resolveBrandName } from '@/theme/skinContext'
import { sanitizeHtml } from '@/utils/utils'
import { RULE_ABOUT_US } from '@/constants/ruleClassify'
import { getApiData, queryRuleDescription } from '@/api/mine'

/**
 * 关于我们（About，规划书 §4.4.22）。
 *
 * 区块：章节头（BUILDING 3D 图标）→ 摄影卡（夜间大楼 + logo 徽章）→
 * `About {brand}` 富文本卡（`queryRuleDescription(classify=4)`）。
 *
 * 两个必须守住的点：
 * 1. **classify 只能是 4（RULE_ABOUT_US）**：2 号在库里写的是提现规则，
 *    java01-vue 用 2 时这里整页显示的是提现规则（常量文件顶部有记录）；
 * 2. 富文本先 `sanitizeHtml()` 再 `v-html`（§9-D1），内容为空不空白页、
 *    给占位文案（§4.4.22）。
 *
 * 刷新：站点级内容接口自带 1 分钟缓存（§9-A2），页面不做 keep-alive，
 * 每次进入 mount 时命中缓存即可（一分钟内 0 请求）。
 */
const { t } = useI18n()
const brandName = resolveBrandName()

// TODO-ASSET: 章节头大楼图标为自制 SVG 占位；摄影卡为「夜间大楼」
// 自制 SVG 占位（support/photo-building）。采买清单见 doc/assets-pending.md。
const assets = {
  building: assetUrl('profile/icon-building-3d.svg'),
  nightBuilding: assetUrl('support/photo-building.svg'),
}

/** 站点 logo 优先，未配置回落皮肤 logo（§4.4.1 / 4.4.22）。 */
const logoSrc = computed(() => siteLogoSrc())

const contentHtml = ref('')
const loaded = ref(false)

const loadAbout = async () => {
  try {
    const res = await queryRuleDescription(RULE_ABOUT_US)
    const data = getApiData(res)
    if (data?.content) contentHtml.value = sanitizeHtml(data.content)
  } catch {
    // 取不到按空内容处理：显示占位文案，不做假加载（拦截器已提示业务错误）。
  } finally {
    loaded.value = true
  }
}

onMounted(loadAbout)
</script>

<style scoped lang="scss">
.about {
  min-height: 100vh;
  padding: 16px var(--page-pad) calc(96px + env(safe-area-inset-bottom, 0px));
}

.about__nav {
  margin-bottom: 10px;
}

.about__head-icon {
  width: 66px;
  height: 66px;
  object-fit: contain;
}

/* ---- 摄影卡 + 品牌徽章 ---- */
.about__hero {
  position: relative;
  overflow: hidden;
  margin-top: 18px;
  border-radius: var(--radius-2xl);
  aspect-ratio: 780 / 520;
  background: var(--night-1);
  box-shadow: var(--titanium-shadow);
}

.about__hero-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.about__badge {
  position: absolute;
  left: 16px;
  bottom: 16px;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  height: 48px;
  padding: 0 18px 0 8px;
  border-radius: var(--radius-full);
  background: var(--color-on-media-chip);
  backdrop-filter: blur(8px);
}

.about__badge-logo {
  width: 34px;
  height: 34px;
  border-radius: 9px;
  object-fit: contain;
}

.about__badge-name {
  font-size: 17px;
  font-weight: 600;
  color: var(--color-primary-foreground);
}

/* ---- 富文本卡 ---- */
.about__card {
  margin-top: 14px;
}

.about__placeholder {
  font-size: 14px;
  line-height: 1.6;
  color: var(--color-text-muted);
}

.about__skeleton {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.about__skeleton-line {
  height: 14px;
  border-radius: var(--radius-xs);
  background: var(--ink-100);
  animation: var(--animate-pulse);

  &:nth-child(2) {
    width: 88%;
  }

  &:nth-child(3) {
    width: 64%;
  }
}
</style>
