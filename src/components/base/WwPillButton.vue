<template>
  <button
    class="ww-pill"
    :class="[
      `ww-pill--${variant}`,
      `ww-pill--${size}`,
      { 'ww-pill--block': block, 'ww-pill--inactive': inactive },
    ]"
    :type="type"
    :disabled="inactive"
    @click="$emit('click', $event)"
  >
    <span v-if="loading" class="ww-pill__spinner" aria-hidden="true"></span>
    <span class="ww-pill__label"><slot /></span>
  </button>
</template>

<script setup>
import { computed } from 'vue'

/**
 * 矩形主按钮（参考站 10px 圆角）。
 *
 * - primary：品牌主色（主题 token）白字，主按钮；
 * - secondary：白底 + 1px 描边，与主按钮同尺寸（并排场景）；
 * - `disabled` 或缺省 `loading` 时整只按钮 40% 透明（截图里的灰色禁用态）。
 */
const props = defineProps({
  /** 外观：primary（品牌色）/ secondary（白底描边） */
  variant: { type: String, default: 'primary' },
  /** 高度档位：md 50 / sm 38 */
  size: { type: String, default: 'md' },
  /** 撑满容器宽度 */
  block: { type: Boolean, default: true },
  /** 禁用（与 loading 合并为同一个灰态） */
  disabled: { type: Boolean, default: false },
  /** 提交中：显示转圈并禁用 */
  loading: { type: Boolean, default: false },
  /** 原生 type；表单内提交用 submit，其余场景保持 button */
  type: { type: String, default: 'button' },
})

defineEmits(['click'])

const inactive = computed(() => props.disabled || props.loading)
</script>

<style scoped lang="scss">
.ww-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border-radius: 10px;
  font-family: var(--font-sans);
  font-weight: 700;
  transition:
    transform var(--duration-fast) var(--ease-out-quart),
    opacity var(--duration-fast) var(--ease-standard);

  &:active {
    transform: scale(0.98);
  }
}

.ww-pill--block {
  display: flex;
  width: 100%;
}

.ww-pill--md {
  height: 46px;
  font-size: 15px;
}

.ww-pill--sm {
  height: 36px;
  padding: 0 16px;
  font-size: 14px;
}

.ww-pill--primary {
  background: var(--color-primary);
  color: var(--color-primary-foreground);
}

.ww-pill--secondary {
  background: var(--color-card-bg);
  border: 1px solid var(--color-divider);
  color: var(--color-text);
}

.ww-pill--inactive {
  opacity: 0.4;
  pointer-events: none;
}

.ww-pill__spinner {
  width: 16px;
  height: 16px;
  border: 2px solid var(--color-primary-foreground);
  border-top-color: transparent;
  border-radius: 50%;
  animation: ww-pill-spin 0.8s linear infinite;
}

@keyframes ww-pill-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
