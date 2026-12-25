<template>
  <div
    class="ww-card"
    :class="[`ww-card--r-${radius}`, `ww-card--p-${padding}`, { 'ww-card--raised': raised }]"
  >
    <slot />
  </div>
</template>

<script setup>
/**
 * 卡片（规划书 §3.5）：卡片底 + 1px 浅描边 + 极淡投影，圆角 12–20。
 *
 * 结构样式在本组件（`ww-*` 稳定类名跟着标记走，抽到哪都自带外观）；
 * 颜色全部走 CSS 变量，皮肤/主题只给变量。
 */
defineProps({
  /** 圆角档位：lg 12 / xl 16 / 2xl 20 */
  radius: { type: String, default: 'lg' },
  /** 内距档位：none 0 / md 18 / lg 22 */
  padding: { type: String, default: 'md' },
  /** 是否带默认投影；false = 只留描边（朴素块） */
  raised: { type: Boolean, default: true },
})
</script>

<style scoped lang="scss">
.ww-card {
  background: var(--color-card-bg);
  border: 1px solid var(--color-divider);
}

.ww-card--raised {
  box-shadow: var(--titanium-shadow);
}

.ww-card--r-lg {
  border-radius: var(--radius-lg);
}

.ww-card--r-xl {
  border-radius: var(--radius-xl);
}

.ww-card--r-2xl {
  border-radius: var(--radius-2xl);
}

.ww-card--p-none {
  padding: 0;
}

.ww-card--p-md {
  padding: 16px;
}

.ww-card--p-lg {
  padding: 18px;
}
</style>
