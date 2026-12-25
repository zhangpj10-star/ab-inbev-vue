<template>
  <button
    class="ww-back"
    :class="`ww-back--${variant}`"
    type="button"
    :aria-label="label"
    @click="goBack"
  >
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M14.5 6 8.5 12l6 6"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  </button>
</template>

<script setup>
import { useRouter } from 'vue-router'

/**
 * 返回钮（圆钮 + 线性箭头）。
 *
 * 二级页（我的产品、产品详情）用它取代整条导航栏：截图里的版式就是
 * 「一个悬浮圆钮 + 章节头」，没有标题栏。
 *
 * 两种底：`default` 白底黑箭头（页面底色上）；`media` 半透明深底白箭头
 * （压在摄影图/产品图 hero 上，截图里产品详情就是这一种；白钮在照片上
 * 对比度不够）。
 *
 * 历史里没有上一页（直接打开链接）时回落 `fallback`，避免返回把用户
 * 带出应用。
 */
const props = defineProps({
  /** 无障碍标签 */
  label: { type: String, default: 'Back' },
  /** 无历史时的回落路由 */
  fallback: { type: String, default: '/home' },
  /** 底色：default 白底 / media 图上的深色半透明底 */
  variant: { type: String, default: 'default' },
})

const router = useRouter()

const goBack = () => {
  if (window.history.length > 1) {
    router.back()
    return
  }
  router.replace(props.fallback)
}
</script>

<style scoped lang="scss">
.ww-back {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: 50%;
  background: var(--color-card-bg);
  color: var(--color-text);
  box-shadow: var(--shadow-sm);
  transition: transform var(--duration-fast) var(--ease-out-quart);

  &:active {
    transform: scale(0.96);
  }

  svg {
    width: 22px;
    height: 22px;
  }
}

.ww-back--media {
  background: var(--color-on-media-chip);
  color: var(--color-primary-foreground);
  box-shadow: none;
  backdrop-filter: blur(6px);
}
</style>
