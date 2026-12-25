<template>
  <div class="payresult">
    <div class="payresult__nav">
      <WwBackButton :label="t('common.back')" fallback="/home" />
    </div>

    <WwSectionHead
      :kicker="t('wallet.result.kicker')"
      :title="t('wallet.result.title')"
      :accent="t('wallet.result.accent')"
    >
      <template #aside>
        <!-- 复用商品域的沙漏（「等待确认」语义；钱包域没有更贴切的图标） -->
        <img class="payresult__head-icon" :src="assets.hourglass" alt="" aria-hidden="true" />
      </template>
    </WwSectionHead>

    <!-- 状态卡：已提交 + 等待渠道确认 + 单号（带得过来才显示）+ 去记录页 -->
    <WwCard class="payresult__card" radius="xl">
      <div class="payresult__status">
        <span class="payresult__badge" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="8.2" stroke="currentColor" stroke-width="1.8" />
            <path
              d="M12 7.6V12l2.9 1.7"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </span>
        <div class="payresult__status-text">
          <div class="payresult__status-title">{{ t('wallet.result.awaitingTitle') }}</div>
          <p class="payresult__status-sub">{{ t('wallet.result.awaitingSub') }}</p>
        </div>
      </div>

      <div v-if="orderNo" class="payresult__order">
        <span class="payresult__order-label">{{ t('wallet.result.orderNo') }}</span>
        <span class="payresult__order-value">{{ orderNo }}</span>
      </div>

      <div class="payresult__perforation" aria-hidden="true"></div>

      <WwPillButton class="payresult__records" block @click="router.replace('/recharge-history')">
        {{ t('wallet.result.viewRecords') }}
      </WwPillButton>
    </WwCard>

    <!-- 未到账引导：记录页里就能对未成功订单发起申诉（§4.4.14） -->
    <WwCard class="payresult__note" radius="xl">
      <h2 class="payresult__note-title">{{ t('wallet.result.noteTitle') }}</h2>
      <p class="payresult__note-text">{{ t('wallet.result.note') }}</p>
      <button type="button" class="payresult__note-link" @click="router.push('/recharge-appeal')">
        {{ t('wallet.result.appealLink') }}
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="m9.5 6 6 6-6 6"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>
    </WwCard>

    <button type="button" class="payresult__home" @click="router.replace('/home')">
      {{ t('wallet.result.backHome') }}
    </button>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import WwBackButton from '@/components/base/WwBackButton.vue'
import WwSectionHead from '@/components/base/WwSectionHead.vue'
import WwCard from '@/components/base/WwCard.vue'
import WwPillButton from '@/components/base/WwPillButton.vue'
import { assetUrl } from '@/utils/asset'
import { useAppStore } from '@/stores/app'

/**
 * 充值结果页（支付提交后的落点，`/recharge/result`）。
 *
 * 三个入口：
 * 1. 充值页提交成功但渠道**没给支付链接**（`paymentUrl` 为空）→ 充值页 replace 到这里；
 * 2. 跳渠道付款后用户**返回本站**（bfcache 恢复）→ 充值页的 pageshow 处理送来这里；
 * 3. 渠道把「同步跳转地址」配成 `<站点域名>/recharge/result` —— 带不带
 *    `?orderNo=` 都能渲染（参数只用于展示单号，不做校验）。
 *
 * 入账以渠道的**异步回调**为准：这里只说「已提交、等待确认」，不臆造成功或失败；
 * 查状态去充值记录（Pending/Completed/Failed），未到账就去申诉。
 */
const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const appStore = useAppStore()

/** 渠道回跳可能带单号；没有也照常渲染（第三种入口没有参数保证）。 */
const orderNo = computed(() => String(route.query.orderNo ?? '').trim())

// TODO-ASSET: 图标为自制 SVG 占位，待替换为渲染图（清单见 doc/assets-pending.md）
const assets = {
  hourglass: assetUrl('products/icon-hourglass-3d.svg'),
}

onMounted(() => {
  // 余额不显示在本屏；回调可能已经入账，标记过期让下一次导航拿到最新余额（§9-A7）。
  appStore.invalidatePlayerInfo()
})
</script>

<style scoped lang="scss">
.payresult {
  min-height: 100vh;
  padding: 0 var(--page-pad) calc(112px + env(safe-area-inset-bottom, 0px));
}

.payresult__nav {
  margin-bottom: 10px;
}

.payresult__head-icon {
  width: 66px;
  height: 66px;
  object-fit: contain;
}

.payresult__card {
  margin-top: 18px;
}

.payresult__status {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.payresult__badge {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  border-radius: 14px;
  background: var(--color-accent-surface);
  color: var(--color-accent-dark);

  svg {
    width: 26px;
    height: 26px;
  }
}

.payresult__status-title {
  font-size: 17px;
  font-weight: 600;
  color: var(--color-text);
}

.payresult__status-sub {
  margin-top: 6px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--color-text-muted);
}

.payresult__order {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 16px;
  padding: 12px 14px;
  border-radius: var(--radius-md);
  background: var(--titanium-2);
}

.payresult__order-label {
  @include mono-label;

  color: var(--color-text-muted);
}

.payresult__order-value {
  font-family: var(--font-mono);
  font-size: 13px;
  font-weight: 500;
  letter-spacing: 0.02em;
  color: var(--color-text);
  word-break: break-all;
}

/* 虚线分隔（与礼包码页同一版式：撕票线） */
.payresult__perforation {
  position: relative;
  margin: 18px -18px;
  border-top: 1px dashed var(--ink-200);
}

.payresult__card .payresult__records {
  margin-top: 4px;
}

/* ---- 未到账引导卡 ---- */
.payresult__note {
  margin-top: 14px;
}

.payresult__note-title {
  font-size: 17px;
  font-weight: 600;
  color: var(--color-text);
}

.payresult__note-text {
  margin-top: 8px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--color-text-muted);
}

.payresult__note-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: 12px;
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text);
  background: none;
  border: none;
  padding: 0;

  svg {
    width: 16px;
    height: 16px;
  }
}

/* ---- 回首页（幽灵按钮） ---- */
.payresult__home {
  display: block;
  width: 100%;
  margin-top: 14px;
  padding: 14px 0;
  border: none;
  background: none;
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text-muted);
  text-align: center;
}
</style>
