<template>
  <div class="ww-segment" :class="{ 'ww-segment--scroll': scrollable }" role="tablist">
    <button
      v-for="item in items"
      :key="item.key"
      type="button"
      role="tab"
      class="ww-segment__item"
      :class="{ 'ww-segment__item--active': item.key === modelValue }"
      :aria-selected="item.key === modelValue"
      @click="$emit('update:modelValue', item.key)"
    >
      {{ item.label }}
    </button>
  </div>
</template>

<script setup>
/**
 * 分段控件（规划书 §3.5）：记录页的状态 chips、Activity 的 7D/14D/30D、
 * 申诉页的双分段共用。
 *
 * 版式来自参考截图：一条浅灰底胶囊槽 + 激活项白底浮起；激活态不用黑底，
 * 黑底是大按钮和价格分档 chips 的语汇，这里要区分开。
 *
 * 四段的长文案（Processing / Completed / Failed，9-G3 统一用词）在 390 宽下
 * 挤不下：`scrollable` 让整条横向滚动，别把词截成 `Processi…`——参考站
 * 同样是溢出可滑的形态。
 */
defineProps({
  /** `[{key, label}]` */
  items: { type: Array, required: true },
  /** 当前选中的 key */
  modelValue: { type: String, required: true },
  /** 段数多/文案长时允许横向滚动（段宽按内容，不再等分） */
  scrollable: { type: Boolean, default: false },
})

defineEmits(['update:modelValue'])
</script>

<style scoped lang="scss">
.ww-segment {
  display: flex;
  gap: 2px;
  padding: 4px;
  border-radius: var(--radius-full);
  background: var(--ink-100);
}

.ww-segment--scroll {
  overflow-x: auto;

  @include hide-scrollbar;
}

.ww-segment__item {
  flex: 1;
  min-width: 0;
  height: 34px;
  padding: 0 10px;
  border-radius: var(--radius-full);
  font-size: 13px;
  font-weight: 500;
  color: var(--color-text-muted);
  white-space: nowrap;
  transition:
    background var(--duration-fast) var(--ease-standard),
    color var(--duration-fast) var(--ease-standard);

  @include ellipsis;
}

.ww-segment--scroll .ww-segment__item {
  flex: none;
  padding: 0 18px;
}

.ww-segment__item--active {
  background: var(--color-card-bg);
  box-shadow: var(--shadow-xs);
  color: var(--color-text);
  font-weight: 600;
}
</style>
