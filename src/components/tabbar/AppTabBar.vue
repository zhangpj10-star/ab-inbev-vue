<template>
  <nav class="ww-tabbar" :aria-label="t('common.tabbar.label')">
    <div class="ww-tabbar__track">
      <!-- 移动的黑色胶囊：跟着激活项 translateX，切换 200ms out-quart（规划书 §3.3） -->
      <span
        class="ww-tabbar__thumb"
        :style="{ transform: `translateX(${activeIndex * 100}%)` }"
        aria-hidden="true"
      ></span>

      <button
        v-for="(tab, index) in tabs"
        :key="tab.key"
        type="button"
        class="ww-tabbar__item"
        :class="{ 'ww-tabbar__item--active': index === activeIndex }"
        @click="go(tab)"
      >
        <svg class="ww-tabbar__icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <template v-if="tab.key === 'today'">
            <path
              d="M4.5 10.4 12 4.4l7.5 6V19a1.6 1.6 0 0 1-1.6 1.6h-3.4v-5.4h-5v5.4H6.1A1.6 1.6 0 0 1 4.5 19Z"
              stroke="currentColor"
              stroke-width="1.75"
              stroke-linejoin="round"
            />
          </template>
          <template v-else-if="tab.key === 'plans'">
            <rect
              x="4"
              y="4"
              width="7"
              height="7"
              rx="2"
              stroke="currentColor"
              stroke-width="1.75"
            />
            <rect
              x="13"
              y="4"
              width="7"
              height="7"
              rx="2"
              stroke="currentColor"
              stroke-width="1.75"
            />
            <rect
              x="4"
              y="13"
              width="7"
              height="7"
              rx="2"
              stroke="currentColor"
              stroke-width="1.75"
            />
            <rect
              x="13"
              y="13"
              width="7"
              height="7"
              rx="2"
              stroke="currentColor"
              stroke-width="1.75"
            />
          </template>
          <template v-else-if="tab.key === 'treasure'">
            <rect
              x="4"
              y="9"
              width="16"
              height="11"
              rx="1.8"
              stroke="currentColor"
              stroke-width="1.75"
            />
            <path
              d="M2.5 6h19v4h-19zM12 6v14"
              stroke="currentColor"
              stroke-width="1.75"
              stroke-linejoin="round"
            />
            <path
              d="M12 6H8.7A2.7 2.7 0 1 1 8.7.6C11.2.6 12 6 12 6ZM12 6h3.3A2.7 2.7 0 1 0 15.3.6C12.8.6 12 6 12 6Z"
              stroke="currentColor"
              stroke-width="1.5"
              stroke-linejoin="round"
            />
          </template>
          <template v-else-if="tab.key === 'network'">
            <circle cx="9" cy="8" r="3.2" stroke="currentColor" stroke-width="1.75" />
            <path
              d="M3.5 19c.5-3.6 2.5-5.5 5.9-5.5s5.4 1.9 5.9 5.5"
              stroke="currentColor"
              stroke-width="1.75"
              stroke-linecap="round"
            />
            <circle cx="17" cy="9" r="2.4" stroke="currentColor" stroke-width="1.75" />
            <path
              d="M16.2 13.6c2.8.1 4.5 1.6 4.8 4.4"
              stroke="currentColor"
              stroke-width="1.75"
              stroke-linecap="round"
            />
          </template>
          <template v-else>
            <circle cx="12" cy="12" r="8.4" stroke="currentColor" stroke-width="1.75" />
            <circle cx="12" cy="10" r="2.8" stroke="currentColor" stroke-width="1.75" />
            <path
              d="M6.9 18.3c1.1-2.1 2.9-3.3 5.1-3.3s4 1.2 5.1 3.3"
              stroke="currentColor"
              stroke-width="1.75"
              stroke-linecap="round"
            />
          </template>
        </svg>
        <span class="ww-tabbar__label">{{ t(tab.labelKey) }}</span>
      </button>
    </div>
  </nav>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { stripSiteCode } from '@/utils/sitePath'

/**
 * 底部胶囊导航（skinSix，规划书 §3.5）。
 *
 * 参考站风格：白底固定底栏，激活项使用品牌色图标/文字与短金色下边线。
 * 图标是内联 SVG（线性、stroke currentColor），不依赖皮肤图片资源。
 *
 * 这里不读布局注册表：abinbev / philipsbd / rolex / starbucksci 共用这一套底栏，`variant` 留给将来接入位，
 * 组件不 import `@/theme`，避免 theme ↔ layouts ↔ 组件 的求值环。
 */
defineProps({
  /** 布局变体标识（skinSix；当前只有一种外观） */
  variant: { type: String, default: 'skinSix' },
})

const route = useRoute()
const router = useRouter()
const { t } = useI18n()

const tabs = [
  { key: 'today', labelKey: 'common.tabbar.today', to: '/home' },
  { key: 'plans', labelKey: 'common.tabbar.plans', to: '/products' },
  { key: 'treasure', labelKey: 'common.tabbar.treasure', to: '/gift-code' },
  { key: 'network', labelKey: 'common.tabbar.network', to: '/team' },
  { key: 'account', labelKey: 'common.tabbar.account', to: '/profile' },
]

const activeKey = computed(() => {
  // /c/<code>/products 是产品页的新地址：先去掉邀请码前缀再比，
  // 否则切到带码的页面后 tab 不高亮。
  const path = stripSiteCode(route.path)
  if (path.startsWith('/products') || path.startsWith('/my-products')) return 'plans'
  if (path.startsWith('/gift-code')) return 'treasure'
  if (path.startsWith('/team')) return 'network'
  if (path.startsWith('/profile')) return 'account'
  return 'today'
})

const activeIndex = computed(() => tabs.findIndex((tab) => tab.key === activeKey.value))

const go = (tab) => {
  // 比较前同样去掉前缀，点当前 tab 才不会把同一个页面再 push 一次；
  // push 的老路径由导航守卫补回当前邀请码。
  if (stripSiteCode(route.path) === tab.to) return
  router.push(tab.to)
}
</script>

<style scoped lang="scss">
/* Reference-style bottom bar: full-width white surface, red/green active icon
   and a short gold rule underneath. */
.ww-tabbar {
  position: fixed;
  z-index: 100;
  left: 0;
  right: 0;
  bottom: 0;
}

.ww-tabbar__track {
  display: flex;
  align-items: stretch;
  height: calc(64px + env(safe-area-inset-bottom, 0px));
  padding-bottom: env(safe-area-inset-bottom, 0px);
  border-top: 1px solid var(--color-divider);
  background: var(--color-card-bg);
  box-shadow: 0 -4px 18px rgba(8, 45, 78, 0.06);
}

.ww-tabbar__thumb {
  display: none;
}

.ww-tabbar__item {
  position: relative;
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  color: var(--color-text-muted);
  transition: color var(--duration-fast) var(--ease-standard);
}

.ww-tabbar__icon {
  width: 22px;
  height: 22px;
}

.ww-tabbar__label {
  font-family: var(--font-display, var(--font-serif));
  font-size: 11px;
  font-weight: 400;
  line-height: 1.2;
  white-space: nowrap;
}

.ww-tabbar__item--active {
  color: var(--color-primary);
}

.ww-tabbar__item--active::after {
  content: '';
  position: absolute;
  left: 50%;
  bottom: 5px;
  width: 22px;
  height: 3px;
  border-radius: 2px;
  background: var(--brand-yellow);
  transform: translateX(-50%);
}
</style>
