<template>
  <div class="rules">
    <div class="rules__nav">
      <WwBackButton :label="t('common.back')" fallback="/home" />
    </div>

    <WwSectionHead
      :kicker="t('support.rules.kicker')"
      :title="t('support.rules.title')"
      :accent="t('support.rules.accent')"
      :sub="t('support.rules.sub')"
    />

    <!-- 富文本卡：queryRuleDescription(classify=1)，与首页公告同一份 1 分钟缓存；
         v-html 前已过 sanitizeHtml（§9-D1），ql-* 排版由 .ww-richtext 提供（§9-D2） -->
    <WwCard v-if="contentHtml || !loaded" class="rules__card" radius="xl">
      <div v-if="contentHtml" class="ww-richtext" v-html="contentHtml"></div>
      <div v-else class="rules__skeleton" aria-hidden="true">
        <div v-for="n in 4" :key="n" class="rules__skeleton-line"></div>
      </div>
    </WwCard>

    <!-- 空内容空态：后台没写规则时给插画 + 文案，不留一张空白卡 -->
    <WwEmpty v-else class="rules__empty" tone="teal" :text="t('support.rules.empty')" />
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import WwBackButton from '@/components/base/WwBackButton.vue'
import WwCard from '@/components/base/WwCard.vue'
import WwEmpty from '@/components/base/WwEmpty.vue'
import WwSectionHead from '@/components/base/WwSectionHead.vue'
import { sanitizeHtml } from '@/utils/utils'
import { RULE_RECHARGE } from '@/constants/ruleClassify'
import { getApiData, queryRuleDescription } from '@/api/mine'

/**
 * 平台规则（Platform rules，规划书 §4.4.23）。
 *
 * 数据 = `queryRuleDescription(classify=1)`，**与首页公告弹窗是同一条**
 * （共用 url+参数缓存，一分钟内打开两处只发一次请求）。参考站没有这个页的
 * 独立截图，版式按设计语汇自绘：章节头（mono + serif 斜体橙）+ 白卡富文本。
 *
 * 空内容（多数站点还没写）→ 空态插画 + 文案，不显示空白卡。
 */
const { t } = useI18n()

const contentHtml = ref('')
const loaded = ref(false)

const loadRules = async () => {
  try {
    const res = await queryRuleDescription(RULE_RECHARGE)
    const data = getApiData(res)
    if (data?.content) contentHtml.value = sanitizeHtml(data.content)
  } catch {
    // 取不到按空内容处理（空态），拦截器已提示业务错误码。
  } finally {
    loaded.value = true
  }
}

onMounted(loadRules)
</script>

<style scoped lang="scss">
.rules {
  min-height: 100vh;
  padding: 16px var(--page-pad) calc(96px + env(safe-area-inset-bottom, 0px));
}

.rules__nav {
  margin-bottom: 10px;
}

.rules__card {
  margin-top: 18px;
}

.rules__empty {
  margin-top: 40px;
}

.rules__skeleton {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.rules__skeleton-line {
  height: 14px;
  border-radius: var(--radius-xs);
  background: var(--ink-100);
  animation: var(--animate-pulse);

  &:nth-child(2) {
    width: 92%;
  }

  &:nth-child(3) {
    width: 84%;
  }

  &:nth-child(4) {
    width: 58%;
  }
}
</style>
