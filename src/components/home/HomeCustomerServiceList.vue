<template>
  <div v-if="items.length" class="ww-cs-list" :class="{ 'ww-cs-list--divided': divider }">
    <button
      v-for="(item, index) in items"
      :key="item.id || item.url || index"
      type="button"
      class="ww-cs-item"
      @click="$emit('open', item.url)"
    >
      <img
        :src="item.icon || fallbackIcon"
        :data-fallback="fallbackIcon"
        alt=""
        class="ww-cs-icon"
        @error="handleIconError"
      />
      <span class="ww-cs-name">{{ item.name }}</span>
      <!-- 人工客服徽标：后台混合配了机器人 + 人工入口时用（客服页独有） -->
      <span v-if="item.isAgent" class="ww-cs-agent">{{ t('support.concierge.agentTag') }}</span>
      <svg class="ww-cs-chevron" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="m9.5 6 6 6-6 6"
          stroke="currentColor"
          stroke-width="1.9"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>
  </div>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import { assetUrl } from '@/utils/asset'

/**
 * 客服入口列表（规划书 §9-E1：业务块必须抽共用组件）。
 *
 * 首页公告弹窗（`HomeCustomerServiceList` 的第一处使用）与 `/concierge`
 * 客服页共用这一份结构与样式 —— 两处各写一份的后果已经发生过一次
 * （见 useHomeCustomerService 的注释：两个皮肤漏掉整个客服块，接口却
 * 一直在正常返回）。
 *
 * 结构与样式都放在组件自己这里（scoped 只作用于组件自己模板里的元素，
 * 样式留在页面会在抽走后整片落空）；颜色走 CSS 变量，主题只给变量。
 *
 * 图标锁死 28px：运营在后台传的图是多大就多大，不锁的话一张 512 的图
 * 会把弹窗撑开。
 */
defineProps({
  /** `[{id, name, url, icon, isAgent}]`，由 useHomeCustomerService / useCustomerService 组装 */
  items: { type: Array, default: () => [] },
  /**
   * 列表上方的分隔线：弹窗里与公告正文之间需要一条（默认）；
   * 客服页里列表上方是章节标题，不需要，传 false 关掉。
   */
  divider: { type: Boolean, default: true },
})

defineEmits(['open'])

const { t } = useI18n()

// TODO-ASSET: 客服图标为自制 SVG 占位，待替换为 96×96 渲染图（清单见 doc/assets-pending.md）
const fallbackIcon = assetUrl('common/icon-cs.svg')

/** 图标加载不出来先退到内置图；内置的也没有就藏掉，不留破图。 */
const handleIconError = (event) => {
  const target = event?.target
  if (!target || !(target instanceof HTMLImageElement)) return
  const fallback = target.dataset.fallback
  if (fallback && target.src !== fallback) {
    target.src = fallback
    return
  }
  target.style.display = 'none'
}
</script>

<style scoped lang="scss">
.ww-cs-list--divided {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--color-divider);
}

.ww-cs-item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  background: var(--titanium-2);
  text-align: left;
  transition: transform var(--duration-fast) var(--ease-out-quart);

  &:active {
    transform: scale(0.99);
  }

  & + & {
    margin-top: 8px;
  }
}

.ww-cs-icon {
  flex: none;
  width: 28px;
  height: 28px;
  object-fit: contain;
}

.ww-cs-name {
  flex: 1;
  min-width: 0;
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text);
  @include ellipsis;
}

.ww-cs-agent {
  flex: none;
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 10px;
  border-radius: var(--radius-full);
  background: var(--floor-3-tint);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: var(--color-status-success);
}

.ww-cs-chevron {
  flex: none;
  width: 16px;
  height: 16px;
  color: var(--color-chevron);
}
</style>
