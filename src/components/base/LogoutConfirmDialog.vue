<template>
  <van-popup
    :show="logoutDialogVisible"
    class="ww-logout"
    round
    teleport="body"
    :close-on-click-overlay="true"
    @update:show="onUpdateShow"
  >
    <div class="ww-logout__panel" role="dialog" aria-modal="true">
      <span class="ww-logout__icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none">
          <path
            d="M14 4.5H7.5A1.5 1.5 0 0 0 6 6v12a1.5 1.5 0 0 0 1.5 1.5H14"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
          />
          <path
            d="m16 8.5 3.5 3.5L16 15.5M19 12h-8.5"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </span>

      <h2 class="ww-logout__title">{{ t('profile.logout.title') }}</h2>
      <p class="ww-logout__message">{{ t('profile.logout.message') }}</p>

      <div class="ww-logout__actions">
        <WwPillButton variant="secondary" block @click="cancelLogout">
          {{ t('common.cancel') }}
        </WwPillButton>
        <WwPillButton class="ww-logout__confirm" block @click="confirmAndLogout">
          {{ t('profile.logout.confirm') }}
        </WwPillButton>
      </div>
    </div>
  </van-popup>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import WwPillButton from '@/components/base/WwPillButton.vue'
import { logoutDialogVisible, useLogout } from '@/composables/useLogout.js'

/**
 * 登出确认弹窗（规划书 §4.4.10 SETTINGS、§9-F1）。
 *
 * 挂在 App.vue（全局唯一触发点在「我的」页），显隐状态在 useLogout 里 ——
 * 与 java01-vue 同做法：页面只调 `confirmLogout()`，不用自己传状态。
 *
 * 清理清单（token / sessionStorage / 内容缓存 / store / keep-alive 卸载）
 * 都在 useLogout 的 logout() 里，这里只负责确认交互。
 * 版式按 skinSix 语汇自绘（圆点图标 + 红确认键），颜色全部走 CSS 变量。
 */
const { t } = useI18n()
const { cancelLogout, confirmAndLogout } = useLogout()

/** 点遮罩关闭（van-popup 的 update:show）——与取消同义。 */
const onUpdateShow = (value) => {
  logoutDialogVisible.value = value
}
</script>

<style scoped lang="scss">
/* van-popup 自身是 vant 管理的元素，宽度/底色只能从外部指定。 */
:global(.ww-logout.van-popup) {
  width: calc(100% - 48px);
  max-width: 320px;
  overflow: visible;
  background: transparent;
}

.ww-logout__panel {
  padding: 26px 22px 22px;
  border-radius: var(--radius-lg);
  background: var(--color-card-bg);
  box-shadow: var(--shadow-xl);
  text-align: center;
}

.ww-logout__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  margin: 0 auto 16px;
  border-radius: 50%;
  background: var(--color-accent-50);
  color: var(--color-status-failed);

  svg {
    width: 30px;
    height: 30px;
  }
}

.ww-logout__title {
  font-family: var(--font-serif);
  font-size: 26px;
  font-weight: 400;
  color: var(--color-text);
}

.ww-logout__message {
  margin-top: 8px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--color-text-muted);
}

.ww-logout__actions {
  display: flex;
  gap: 10px;
  margin-top: 22px;
}

.ww-logout__actions .ww-pill {
  flex: 1 1 0;
  min-width: 0;
  height: 46px;
  font-size: 14px;
}

/* 确认键染红（danger 语义色）：比默认黑底更能表达「危险动作」。
   选择器带容器是为了盖过子组件自己的 .ww-pill--primary 规则。 */
.ww-logout__actions .ww-logout__confirm {
  background: var(--color-status-failed);
  color: var(--color-primary-foreground);
}
</style>
