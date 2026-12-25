<template>
  <div class="ww-empty">
    <!-- 空态插画：拱门 + 门铃 + 绿植（自制内联 SVG，可 CSS 变量上色）。 -->
    <svg
      class="ww-empty__art"
      :class="`ww-empty__art--${tone}`"
      viewBox="0 0 132 112"
      fill="none"
      aria-hidden="true"
    >
      <rect class="ww-empty__bg" width="132" height="112" rx="26" />
      <!-- 拱门：外框 + 内门洞 -->
      <path
        d="M34 90V56c0-9.94 8.06-18 18-18s18 8.06 18 18v34"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
      />
      <path
        d="M46 90V59c0-3.31 2.69-6 6-6s6 2.69 6 6v31"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        opacity="0.5"
      />
      <!-- 门铃：挂在拱顶，圆钮 + 吊杆 -->
      <path d="M52 27v4" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" />
      <path
        d="M47.5 43.5c0-2.49 2.01-4.5 4.5-4.5s4.5 2.01 4.5 4.5c0 1.66.9 3.02 1.9 3.9H45.6c1-.88 1.9-2.24 1.9-3.9Z"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linejoin="round"
      />
      <circle cx="52" cy="49.6" r="1.1" fill="currentColor" />
      <!-- 地面线 -->
      <path
        d="M24 90h84"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        opacity="0.45"
      />
      <!-- 绿植：花盆 + 两片叶子 -->
      <path
        d="M83 90h20l-2.6 9.5a3 3 0 0 1-2.9 2.2h-9a3 3 0 0 1-2.9-2.2L83 90Z"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linejoin="round"
      />
      <path
        d="M93 86c-5.5-1.6-8.6-6-8.6-11.8 5.9 0 8.9 4.3 8.6 11.8Z"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linejoin="round"
      />
      <path
        d="M93.6 86c4.8-1.4 7.5-5.3 7.5-10.3-5.1 0-7.8 3.7-7.5 10.3Z"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linejoin="round"
      />
      <path d="M93 70v16" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" />
    </svg>

    <p v-if="text" class="ww-empty__text">{{ text }}</p>
    <WwPillButton v-if="actionText" size="sm" class="ww-empty__action" @click="$emit('action')">
      {{ actionText }}
    </WwPillButton>
  </div>
</template>

<script setup>
import WwPillButton from './WwPillButton.vue'

/**
 * 空态（规划书 §3.5）：拱门线条插画（tint 底轮换）+ 一句文案 + 可选主按钮。
 * 全项目空态统一用它（替代 java01-vue 的 noData.vue / 页面各自的 van-empty）。
 */
defineProps({
  /** 一句文案 */
  text: { type: String, default: '' },
  /** 可选主按钮文案；为空则不渲染按钮 */
  actionText: { type: String, default: '' },
  /** 插画 tint：green / teal / orange（按页面轮换） */
  tone: { type: String, default: 'green' },
})

defineEmits(['action'])
</script>

<style scoped lang="scss">
.ww-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 14px;
  padding: 28px 16px;
  border: 1px dashed var(--color-divider);
  border-radius: var(--radius-lg);
  background: var(--color-card-bg);
  text-align: center;
}

.ww-empty__art {
  display: none;
}

.ww-empty__art--green {
  --ww-empty-bg: var(--floor-3-tint);
}

.ww-empty__art--teal {
  --ww-empty-bg: var(--floor-4-tint);
}

.ww-empty__art--orange {
  --ww-empty-bg: var(--floor-1-tint);
}

.ww-empty__bg {
  fill: var(--ww-empty-bg, var(--titanium-3));
}

.ww-empty__text {
  max-width: 260px;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.5;
  color: var(--color-primary);
}

.ww-empty__action {
  min-width: 160px;
}
</style>
