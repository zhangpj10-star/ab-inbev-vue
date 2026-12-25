<template>
  <button class="ww-fab" type="button" :aria-label="label" @click="$emit('click', $event)">
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M20 12.2c0 3.98-3.58 7.2-8 7.2-.94 0-1.85-.15-2.68-.42L5.2 20.2l.9-3.2C4.79 15.75 4 14.07 4 12.2c0-3.98 3.58-7.2 8-7.2s8 3.22 8 7.2Z"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linejoin="round"
      />
      <path
        d="M8.6 12.2h.01M12 12.2h.01M15.4 12.2h.01"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
      />
    </svg>
  </button>
</template>

<script setup>
/**
 * 客服悬浮钮（规划书 §3.5）：56px 白色圆钮 + 线性聊天气泡。
 *
 * 右下角固定，`bottom` 让开底部胶囊导航（62px 高 + 14px 底距 + 24px 间隙）。
 * 外观与位置在这里；跳转由 Layout 接线到 `/concierge`（tab 页与二级页都挂着它）。
 */
defineProps({
  /** 无障碍标签 */
  label: { type: String, default: 'Support' },
})

defineEmits(['click'])
</script>

<style scoped lang="scss">
.ww-fab {
  position: fixed;
  z-index: 60;
  right: max(16px, calc((100vw - var(--content-max)) / 2 + 16px));
  bottom: calc(62px + 14px + 24px);
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: var(--color-card-bg);
  color: var(--color-text);
  box-shadow: var(--shadow-md);
  transition: transform var(--duration-fast) var(--ease-out-quart);

  &:active {
    transform: scale(0.96);
  }

  svg {
    width: 24px;
    height: 24px;
  }
}
</style>
