<template>
  <div class="gift">
    <div class="gift__head">
      <h1 class="gift__title">{{ t('common.tabbar.treasure') }}</h1>
    </div>

    <!-- 兑换卡：GIFT CODE + 大号输入 + 提示 + 虚线分隔 + Redeem -->
    <WwCard class="gift__card" radius="xl">
      <div class="gift__card-head">
        <span class="gift__icon" aria-hidden="true">
          <img :src="assets.gift" alt="" />
        </span>
        <span class="gift__card-title">{{ t('perks.giftCode.inputTitle') }}</span>
      </div>

      <input
        class="gift__input"
        type="text"
        :value="code"
        :placeholder="t('perks.giftCode.placeholder')"
        autocapitalize="characters"
        autocomplete="off"
        autocorrect="off"
        spellcheck="false"
        :aria-label="t('perks.giftCode.inputTitle')"
        @input="onCodeInput"
      />
      <p class="gift__hint">{{ t('perks.giftCode.hint') }}</p>

      <div class="gift__perforation" aria-hidden="true"></div>

      <WwPillButton
        class="gift__redeem"
        block
        :disabled="!code"
        :loading="submitting"
        @click="redeem"
      >
        {{ t('perks.giftCode.redeem') }}
      </WwPillButton>
    </WwCard>

    <!-- 已兑换列表没有接口（§4.4.18 整段省略）→ 换成一句诚实的引导 -->
    <WwCard class="gift__note" radius="xl">
      <h2 class="gift__note-title">{{ t('perks.giftCode.noteTitle') }}</h2>
      <p class="gift__note-text">{{ t('perks.giftCode.note') }}</p>
      <button type="button" class="gift__note-link" @click="router.push('/fund-flow')">
        {{ t('perks.giftCode.goActivity') }}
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
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { showToast } from 'vant'
import WwCard from '@/components/base/WwCard.vue'
import WwPillButton from '@/components/base/WwPillButton.vue'
import { assetUrl } from '@/utils/asset'
import { isApiSuccess, receiveRedPacket, sanitizeGiftCode } from '@/api/mine'
import { useAppStore } from '@/stores/app'
import { useSubmitGuard } from '@/composables/useSubmitGuard'

/**
 * 礼包码（规划书 §4.4.18）。
 *
 * - 输入：`autocapitalize="characters"` + 逐次过滤（`sanitizeGiftCode`：去空白、
 *   转大写）——样式上的 `text-transform: uppercase` 只影响显示，提交值必须是
 *   过滤后的串；空值不发请求；
 * - 提交 `receiveRedPacket({redPacketCode})`；成功 → toast + 清空输入 +
 *   `loadPlayerInfo({force:true})`（动钱动作，§9-A7）；
 * - 参考站的「My redeemed codes」需要查询已领红包的接口，后端没有 → 整段省略，
 *   换成一句引导（已省下的额度在 Activity 里能看到）。
 */
const router = useRouter()
const { t } = useI18n()
const appStore = useAppStore()

// TODO-ASSET: 图标是自制 SVG 占位，待替换为渲染图（清单见 doc/assets-pending.md）
const assets = {
  giftBox: assetUrl('perks/icon-gift-box-3d.svg'),
  gift: assetUrl('home/icon-gift-3d.svg'),
}

const code = ref('')

/**
 * 输入过滤：每次输入都收敛成「无空白 + 大写」。
 *
 * 过滤后的值直接写回 DOM（`event.target.value`）——`:value` 绑定的变化不保证
 * 覆盖掉输入框里的原始字符（值没变就不会重渲染），粘贴带空格的码时会留下空格。
 *
 * @param {InputEvent} event 输入事件
 * @returns {void}
 */
const onCodeInput = (event) => {
  const filtered = sanitizeGiftCode(event.target.value)
  code.value = filtered
  if (event.target.value !== filtered) event.target.value = filtered
}

const { submitting, submit: redeem } = useSubmitGuard(async () => {
  const value = sanitizeGiftCode(code.value)
  if (!value) {
    showToast(t('perks.giftCode.required'))
    return
  }
  try {
    const res = await receiveRedPacket(value)
    if (!isApiSuccess(res)) {
      // 失败提示按后端 msg（拦截器已按业务码弹过；这里兜底没有 msg 的形态）。
      showToast(res?.msg || t('perks.giftCode.failed'))
      return
    }
    showToast(t('perks.giftCode.success'))
    code.value = ''
    await appStore.loadPlayerInfo({ force: true })
  } catch {
    // 网络 / 超时：绝不给「兑换成功」的假象。
    showToast(t('perks.giftCode.failed'))
  }
})
</script>

<style scoped lang="scss">
.gift {
  min-height: 100vh;
  padding: 16px var(--page-pad) calc(88px + env(safe-area-inset-bottom, 0px));
}

.gift__head {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 12px;
}

.gift__title {
  font-family: var(--font-display, var(--font-serif));
  font-size: 20px;
  font-weight: 700;
  color: var(--color-primary);
}

.gift__card {
  margin-top: 0;
  background: var(--color-primary);
  border-color: var(--color-primary);
  color: var(--color-primary-foreground);
}

.gift__card-head {
  display: flex;
  align-items: center;
  gap: 10px;
}

.gift__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.12);

  img {
    width: 28px;
    height: 28px;
    object-fit: contain;
  }
}

.gift__card-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-primary-foreground);
}

.gift__input {
  width: 100%;
  height: 48px;
  margin-top: 16px;
  padding: 0 18px;
  border-radius: var(--radius-md);
  border: 1px solid var(--color-divider);
  background: var(--titanium-2);
  font-family: var(--font-mono);
  font-size: 20px;
  font-weight: 500;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  /* 参考站把兑换码输入居中（mono 大写「ENTER CODE」居中是一处版式特征）；
     会员输入时居中同样更易核对长码。 */
  text-align: center;
  color: var(--color-text);
  outline: none;

  &::placeholder {
    color: var(--color-placeholder);
  }

  &:focus {
    border-color: var(--ink-200);
  }
}

.gift__hint {
  margin-top: 10px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.82);
}

/* 虚线分隔（参考版式里的撕票线：两侧半圆缺口 + 虚线） */
.gift__perforation {
  position: relative;
  margin: 18px -18px;
  border-top: 1px dashed var(--ink-200);
}

.gift__card .gift__redeem {
  margin-top: 4px;
  /* 参考版式：Redeem 是这一页的「福利/礼包」动作，用主题强调色而不是黑色主按钮；
     禁用态仍走 WwPillButton 的 40% 透明 —— 淡珊瑚就是截图里的禁用外观。
     选择器带容器是为了盖过子组件自己的 .ww-pill--primary 规则。 */
  background: var(--color-accent);
}

/* ---- 引导卡（代替无接口的已兑换列表） ---- */
.gift__note {
  margin-top: 14px;
}

.gift__note-title {
  font-size: 17px;
  font-weight: 600;
  color: var(--color-text);
}

.gift__note-text {
  margin-top: 8px;
  font-size: 13px;
  line-height: 1.6;
  color: var(--color-text-muted);
}

.gift__note-link {
  display: flex;
  align-items: center;
  gap: 2px;
  min-height: 44px;
  margin-top: 4px;
  font-size: 14px;
  font-weight: 600;
  color: var(--color-accent-dark);

  svg {
    width: 16px;
    height: 16px;
  }
}
.gift__redeem.ww-pill {
  background: transparent;
  border: 1px solid var(--brand-yellow);
  color: var(--brand-yellow);
}
</style>
