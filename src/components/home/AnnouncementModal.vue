<template>
  <Teleport to="body">
    <transition name="ww-ann-fade">
      <div v-if="show" class="ww-ann" @click.self="close">
        <div class="ww-ann__panel" role="dialog" aria-modal="true">
          <div class="ww-ann__head">
            <span class="ww-ann__chip">
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M4 10.5v3a1 1 0 0 0 1 1h2l8 4.5V5L7 9.5H5a1 1 0 0 0-1 1Z"
                  stroke="currentColor"
                  stroke-width="1.75"
                  stroke-linejoin="round"
                />
                <path
                  d="M18 9.4c.8.6 1.3 1.5 1.3 2.6s-.5 2-1.3 2.6"
                  stroke="currentColor"
                  stroke-width="1.75"
                  stroke-linecap="round"
                />
              </svg>
              {{ t('home.notice.chip') }}
            </span>
            <button
              class="ww-ann__close"
              type="button"
              :aria-label="t('common.close')"
              @click="close"
            >
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M6.5 6.5l11 11m0-11-11 11"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                />
              </svg>
            </button>
          </div>

          <div class="ww-ann__body">
            <!-- 富文本来自后台运营（classify=1），调用方已过 sanitizeHtml()。 -->
            <div class="ww-richtext ww-ann__html" v-html="html"></div>

            <HomeCustomerServiceList :items="items" @open="$emit('open-service', $event)" />
          </div>

          <div class="ww-ann__foot">
            <WwPillButton block @click="primary">{{ primaryLabel }}</WwPillButton>
          </div>
        </div>
      </div>
    </transition>
  </Teleport>
</template>

<script setup>
import { computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import WwPillButton from '@/components/base/WwPillButton.vue'
import HomeCustomerServiceList from './HomeCustomerServiceList.vue'

/**
 * 首页公告弹窗（规划书 §3.5 AnnouncementModal）。
 *
 * 结构：奶油头（ANNOUNCEMENT chip + 关闭钮）→ 白底富文本（已 sanitize）→
 * 客服入口列表 → 黑色 pill 底部按钮。
 *
 * 底部按钮的语义（规划书 §4.4.4）：**有客服链接则用客服**
 * （打开第一条渠道），**无则跳 `/concierge`**（参考站这里就是
 * 「Telegram group」这类按钮，标签取第一条客服的名称）。
 */
const props = defineProps({
  /** 显隐（v-model:show） */
  show: { type: Boolean, default: false },
  /** 已 sanitize 的富文本 */
  html: { type: String, default: '' },
  /** 客服渠道 `[{id, name, url, icon}]` */
  items: { type: Array, default: () => [] },
})

const emit = defineEmits(['update:show', 'open-service'])

const router = useRouter()
const { t } = useI18n()

const primaryLabel = computed(() => props.items[0]?.name || t('home.notice.support'))

const close = () => {
  emit('update:show', false)
}

/** 有客服：打开第一条渠道；没有：去客服页找（弹窗收起）。 */
const primary = () => {
  const first = props.items[0]
  if (first) {
    emit('open-service', first.url)
    close()
    return
  }
  close()
  router.push('/concierge')
}

// 弹窗打开时锁住背后的页面滚动（关闭或卸载时恢复）。
watch(
  () => props.show,
  (visible) => {
    document.body.style.overflow = visible ? 'hidden' : ''
  },
  { immediate: true },
)
</script>

<style scoped lang="scss">
.ww-ann {
  position: fixed;
  inset: 0;
  z-index: 200;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
  background: var(--color-scrim);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
}

.ww-ann__panel {
  display: flex;
  flex-direction: column;
  width: min(360px, 100%);
  max-height: 100%;
  overflow: hidden;
  border-radius: var(--radius-lg);
  background: var(--color-card-bg);
  box-shadow: var(--shadow-lg);
}

.ww-ann__head {
  position: relative;
  display: flex;
  align-items: center;
  padding: 16px 16px 14px;
  background: var(--color-page-bg);
}

.ww-ann__chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 34px;
  padding: 0 14px;
  border: 1px solid var(--color-divider);
  border-radius: var(--radius-full);
  background: var(--color-card-bg);
  color: var(--color-text);

  @include mono-label;

  svg {
    width: 16px;
    height: 16px;
  }
}

.ww-ann__close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  margin-left: auto;
  border-radius: 50%;
  background: var(--color-card-bg);
  color: var(--color-text);
  box-shadow: var(--shadow-xs);

  svg {
    width: 18px;
    height: 18px;
  }
}

.ww-ann__body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 18px 16px;
  background: var(--color-card-bg);
}

.ww-ann__html {
  font-size: 14px;
  line-height: 1.6;
}

.ww-ann__foot {
  padding: 12px 16px calc(16px + env(safe-area-inset-bottom, 0px));
  background: var(--color-card-bg);
}

/* 弹窗出入场：out-expo 260ms（规划书 §3.3） */
.ww-ann-fade-enter-active,
.ww-ann-fade-leave-active {
  transition: opacity 0.26s var(--ease-out-expo);
}

.ww-ann-fade-enter-from,
.ww-ann-fade-leave-to {
  opacity: 0;
}
</style>
