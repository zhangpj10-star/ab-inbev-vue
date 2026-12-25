<template>
  <component
    :is="clickable ? 'button' : 'span'"
    class="ww-chip"
    :class="[`ww-chip--${size}`, `ww-chip--${tone}`, { 'ww-chip--active': active }]"
    :type="clickable ? 'button' : undefined"
    @click="clickable ? $emit('click', $event) : undefined"
  >
    <slot />
  </component>
</template>

<script setup>
/**
 * 胶囊 chip（规划书 §3.5）：价格分档、状态标签、可选标记共用。
 *
 * - 默认：白底描边；`active`：品牌主色底白字（截图价格分档「All」）；
 * - tone 走语义色（success/warning/danger），用于状态；
 * - 高度：md 36（分档 chips）/ sm 26（小号标记，如金额区间与手续费提示）。
 */
defineProps({
  /** 选中态：品牌色底白字 */
  active: { type: Boolean, default: false },
  /** 语义色：default / success / warning / danger */
  tone: { type: String, default: 'default' },
  /** 尺寸：md 36 / sm 26 */
  size: { type: String, default: 'md' },
  /** 可点击时渲染为 button */
  clickable: { type: Boolean, default: false },
})

defineEmits(['click'])
</script>

<style scoped lang="scss">
.ww-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  gap: 6px;
  border-radius: 9px;
  border: 1px solid var(--color-divider);
  background: var(--color-card-bg);
  color: var(--color-text);
  font-weight: 500;
  white-space: nowrap;
}

.ww-chip--md {
  height: 34px;
  padding: 0 14px;
  font-size: 13px;
}

.ww-chip--sm {
  height: 26px;
  padding: 0 10px;
  font-size: 12px;
}

.ww-chip--active {
  background: var(--color-primary);
  border-color: var(--color-primary);
  color: var(--color-primary-foreground);
  box-shadow: var(--chip-active-shadow, none);
}

.ww-chip--success {
  background: var(--floor-3-tint);
  border-color: transparent;
  color: var(--color-status-success);
}

.ww-chip--warning {
  background: var(--floor-2-tint);
  border-color: transparent;
  color: var(--color-status-pending);
}

.ww-chip--danger {
  background: var(--color-accent-50);
  border-color: transparent;
  color: var(--color-status-failed);
}
</style>
