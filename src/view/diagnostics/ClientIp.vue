<template>
  <div class="diag">
    <WwSectionHead
      class="diag__head"
      :kicker="t('diagnostics.kicker')"
      :title="t('diagnostics.title')"
      :accent="t('diagnostics.titleAccent')"
      :sub="t('diagnostics.subtitle')"
    />

    <div v-if="loading" class="diag__hint">{{ t('diagnostics.checking') }}</div>
    <div v-else-if="error" class="diag__hint diag__hint--bad">
      {{ t('diagnostics.loadFailed', { message: error }) }}
    </div>

    <template v-else-if="info">
      <WwCard class="diag__card" radius="xl" padding="lg">
        <div class="diag__label">{{ t('diagnostics.ipLabel') }}</div>
        <div class="diag__ip">{{ info.clientIp || t('diagnostics.emptyValue') }}</div>
        <div class="diag__note">{{ t('diagnostics.rateLimitNote') }}</div>
      </WwCard>

      <div class="diag__banner" :class="ipLost ? 'diag__banner--bad' : 'diag__banner--ok'">
        {{ ipLost ? t('diagnostics.ipLost') : t('diagnostics.ipOk') }}
      </div>

      <WwCard class="diag__card" radius="xl" padding="lg">
        <div class="diag__label">{{ t('diagnostics.rateLimitLabel') }}</div>
        <div v-for="bucket in buckets" :key="bucket.scope" class="diag__row">
          <span class="diag__key">{{ scopeLabel(bucket.scope) }}</span>
          <span class="diag__value" :class="{ 'diag__value--bad': bucket.blocked }">
            {{ bucket.used }} / {{ bucket.max }}
            <em v-if="bucket.resetSeconds >= 0">
              · {{ t('diagnostics.resetIn', { seconds: bucket.resetSeconds }) }}
            </em>
          </span>
        </div>
        <div v-if="!buckets.length" class="diag__note">{{ t('diagnostics.rateLimitEmpty') }}</div>
      </WwCard>

      <WwCard class="diag__card" radius="xl" padding="lg">
        <div class="diag__label">{{ t('diagnostics.prevHopLabel') }}</div>
        <div class="diag__row">
          <span class="diag__key">{{ t('diagnostics.remoteIpLabel') }}</span>
          <span class="diag__value">{{ info.remoteIp || t('diagnostics.emptyValue') }}</span>
        </div>
        <div class="diag__row">
          <span class="diag__key">{{ t('diagnostics.hostLabel') }}</span>
          <span class="diag__value">{{ info.host || t('diagnostics.emptyValue') }}</span>
        </div>
        <div class="diag__row">
          <span class="diag__key">{{ t('diagnostics.siteLabel') }}</span>
          <span class="diag__value" :class="{ 'diag__value--bad': !info.siteCode }">
            {{ info.siteCode || t('diagnostics.siteMissing') }}
          </span>
        </div>
      </WwCard>

      <WwCard v-if="headerRows.length" class="diag__card" radius="xl" padding="lg">
        <div class="diag__label">{{ t('diagnostics.headerLabel') }}</div>
        <div v-for="row in headerRows" :key="row.name" class="diag__row">
          <span class="diag__key">{{ row.name }}</span>
          <span class="diag__value" :class="{ 'diag__value--muted': !row.value }">
            {{ row.value || t('diagnostics.emptyValue') }}
          </span>
        </div>
      </WwCard>

      <div class="diag__actions">
        <WwPillButton block @click="load">{{ t('diagnostics.checkAgain') }}</WwPillButton>
        <WwPillButton block variant="secondary" @click="copyAll">
          {{ t('diagnostics.copyAll') }}
        </WwPillButton>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import WwCard from '@/components/base/WwCard.vue'
import WwPillButton from '@/components/base/WwPillButton.vue'
import WwSectionHead from '@/components/base/WwSectionHead.vue'
import { getClientIp } from '@/api/diagnostics.js'
import { copyText } from '@/utils/utils.js'

/**
 * 排障页（规划书 §4.4.25）：当前出口 IP + 限流额度。
 *
 * 免登录请求（`getClientIp` 带 hideErrorToast）、路由带 `meta.authFree`：
 * 带着过期 token 打开它不能触发 401 —— 要查的恰恰是被限流挡在登录外的人。
 */
const { t } = useI18n()

const info = ref(null)
const loading = ref(true)
const error = ref('')

const buckets = computed(() => info.value?.rateLimit || [])

/** 转发头按名字排序展示，键值一一对应（值可能为空串）。 */
const headerRows = computed(() => {
  const headers = info.value?.headers || {}
  return Object.entries(headers)
    .map(([name, value]) => ({ name, value: value == null ? '' : String(value) }))
    .sort((a, b) => a.name.localeCompare(b.name))
})

/**
 * 转发头丢没丢，就看这两个值是不是同一个。
 *
 * 相等意味着后端只拿到了上一跳（caddy / 反代）的地址 —— 那个地址对所有访客都
 * 一样，按 IP 计的限流于是全站共用一个桶。这就是「正常玩家成片 429」的样子。
 */
const ipLost = computed(() => {
  const data = info.value
  if (!data) return false
  return !data.clientIp || data.clientIp === data.remoteIp
})

const scopeLabel = (scope) => {
  if (scope === 'player:login') return t('diagnostics.scopeLogin')
  if (scope === 'player:register') return t('diagnostics.scopeRegister')
  return t('diagnostics.scopeUnknown', { scope })
}

const load = async () => {
  loading.value = true
  error.value = ''
  try {
    const res = await getClientIp()
    if (Number(res?.code) !== 200) {
      error.value = res?.msg || `code ${res?.code}`
      info.value = null
    } else {
      info.value = res.data || null
    }
  } catch (e) {
    error.value = e?.message || String(e)
    info.value = null
  } finally {
    loading.value = false
  }
}

const copyAll = () => copyText(JSON.stringify(info.value, null, 2), t('common.copied'))

onMounted(load)
</script>

<style scoped lang="scss">
.diag {
  min-height: 100vh;
  padding: 24px 12px 32px;
  background: var(--color-page-bg);
}

.diag__head {
  margin: 0 6px;
}

.diag__hint {
  margin-top: 20px;
  padding: 24px 0;
  text-align: center;
  font-size: 14px;
  color: var(--color-text-muted);
}

.diag__hint--bad {
  color: var(--color-status-failed);
}

.diag__card {
  margin-top: 14px;
}

.diag__label {
  @include mono-label;

  color: var(--color-text-muted);
}

.diag__ip {
  margin-top: 8px;
  font-family: var(--font-mono);
  font-size: 22px;
  font-weight: 600;
  color: var(--color-text);
  word-break: break-all;
}

.diag__note {
  margin-top: 6px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--color-text-muted);
}

.diag__banner {
  margin-top: 14px;
  padding: 12px 14px;
  border-radius: var(--radius-md);
  font-size: 13px;
  line-height: 1.6;
}

.diag__banner--bad {
  background: var(--color-accent-surface);
  color: var(--color-status-failed);
}

.diag__banner--ok {
  background: var(--floor-3-tint);
  color: var(--color-status-success);
}

.diag__row {
  display: flex;
  align-items: baseline;
  gap: 10px;
  padding: 7px 0;
  border-top: 1px solid var(--titanium-edge);
  font-size: 13px;

  &:first-of-type {
    border-top: 0;
    margin-top: 4px;
  }
}

.diag__key {
  flex: 0 0 40%;
  color: var(--color-text-muted);
  word-break: break-all;
}

.diag__value {
  flex: 1;
  font-family: var(--font-mono);
  color: var(--color-text);
  word-break: break-all;

  em {
    font-style: normal;
    color: var(--color-text-muted);
  }
}

.diag__value--muted {
  color: var(--color-text-muted);
}

.diag__value--bad {
  color: var(--color-status-failed);
  font-weight: 600;
}

.diag__actions {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 20px 6px 0;
}
</style>
