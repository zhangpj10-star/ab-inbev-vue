<template>
  <van-popup
    :show="show"
    class="ww-pin"
    position="bottom"
    round
    :style="{ overflow: 'hidden' }"
    @update:show="emit('update:show', $event)"
    @closed="onClosed"
  >
    <div class="ww-pin__body">
      <h2 class="ww-pin__title">{{ title }}</h2>
      <p class="ww-pin__desc">{{ desc }}</p>

      <!-- 六个输入位：只显示圆点，不渲染真实数字 -->
      <div class="ww-pin__dots" role="group" :aria-label="title">
        <span
          v-for="index in 6"
          :key="index"
          class="ww-pin__dot"
          :class="{ 'ww-pin__dot--filled': index <= pin.length }"
        ></span>
      </div>
    </div>

    <!-- 自绘数字键盘：不引第三方键盘组件，样式全部走 token -->
    <div class="ww-pin__keyboard">
      <button
        v-for="key in ['1', '2', '3', '4', '5', '6', '7', '8', '9']"
        :key="key"
        type="button"
        class="ww-pin__key"
        @click="append(key)"
      >
        {{ key }}
      </button>
      <button
        type="button"
        class="ww-pin__key ww-pin__key--icon"
        :aria-label="t('wallet.pin.hideKeyboard')"
        @click="emit('update:show', false)"
      >
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M4 14.5h16M6.5 10.5 6 6.8M10.9 10.3l-.6-4.2M15.2 10.3l.7-4.2M19 14.5l-.6-3.9"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
          />
        </svg>
      </button>
      <button type="button" class="ww-pin__key" @click="append('0')">0</button>
      <button
        type="button"
        class="ww-pin__key ww-pin__key--icon"
        :aria-label="t('wallet.pin.delete')"
        @click="removeLast()"
      >
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M9.5 6H19a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9.5L3 12l6.5-6Z"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linejoin="round"
          />
          <path
            d="m11.5 9.5 5 5m0-5-5 5"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
          />
        </svg>
      </button>
    </div>
  </van-popup>
</template>

<script setup>
import { useI18n } from 'vue-i18n'

/**
 * 支付密码弹层（规划书 §4.4.12、§9-C5）。
 *
 * java01-vue 里这个组件写好了但从未接线；本项目的提现流程接上它 ——
 * 只有 `hasPayPassword === true` 的账号才弹（能不能设支付密码是后台的事，
 * 多数账号没有）。
 *
 * 版式按 skinSix 语汇自绘（六个圆点 + 数字键盘），不复用 java01-vue 的
 * 图标/字体资源。输入满 6 位的后续动作由调用方监听 `pin` 决定。
 */
const props = defineProps({
  show: { type: Boolean, default: false },
  /** 已输入的密码（圆点数量）；输入动作通过 update:pin 回传 */
  pin: { type: String, default: '' },
  title: { type: String, default: '' },
  desc: { type: String, default: '' },
})

const emit = defineEmits(['update:show', 'update:pin'])
const { t } = useI18n()

const append = (key) => {
  if (String(props.pin).length >= 6) return
  emit('update:pin', String(props.pin) + key)
}

const removeLast = () => {
  emit('update:pin', String(props.pin).slice(0, -1))
}
</script>

<style scoped lang="scss">
.ww-pin {
  /* 居中不用 transform：vant popup 的滑入动画自己要用 transform，
     两边抢同一个属性时动画的 transitionend 永远不触发（class 卡在
     enter-from，面板还会偏出屏幕）。与底部粘性条同款写法：定 left/right。 */
  left: max(0px, calc((100vw - var(--content-max)) / 2));
  right: max(0px, calc((100vw - var(--content-max)) / 2));
  width: auto;
}

.ww-pin__body {
  padding: 22px var(--page-pad) 6px;
  text-align: center;
}

.ww-pin__title {
  font-family: var(--font-serif);
  font-size: 26px;
  font-weight: 400;
  color: var(--color-text);
}

.ww-pin__desc {
  margin-top: 6px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--color-text-muted);
}

.ww-pin__dots {
  display: flex;
  justify-content: center;
  gap: 12px;
  margin: 22px 0 10px;
}

.ww-pin__dot {
  width: 15px;
  height: 15px;
  border-radius: 50%;
  border: 1.5px solid var(--ink-200);
  background: var(--color-card-bg);
}

.ww-pin__dot--filled {
  background: var(--color-primary);
  border-color: var(--color-primary);
}

.ww-pin__keyboard {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  padding: 12px var(--page-pad) calc(16px + env(safe-area-inset-bottom, 0px));
}

.ww-pin__key {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 52px;
  border-radius: var(--radius-sm);
  background: var(--color-card-bg);
  border: 1px solid var(--titanium-edge);
  color: var(--color-text);
  font-size: 21px;
  font-weight: 500;
  transition: background var(--duration-instant) var(--ease-standard);

  &:active {
    background: var(--ink-100);
  }

  svg {
    width: 24px;
    height: 24px;
  }
}
</style>
