<template>
  <div class="ww-head" :class="{ 'ww-head--stacked': stacked }">
    <div class="ww-head__main">
      <div
        v-if="kicker"
        class="ww-head__kicker"
        :class="{ 'ww-head__kicker--accent': kickerAccent }"
      >
        {{ kicker }}
      </div>
      <h1 class="ww-head__title">
        <slot>
          {{ title }}<em v-if="accent" class="ww-em">{{ ' ' + accent }}</em>
        </slot>
      </h1>
      <!--      <p v-if="sub" class="ww-head__sub">{{ sub }}</p>-->
    </div>
    <div v-if="$slots.aside" class="ww-head__aside">
      <slot name="aside" />
    </div>
  </div>
</template>

<script setup>
/**
 * 章节头（规划书 §3.5）：结构固定三层 ——
 * `.ww-kicker`（mono 11px 大写）→ `.ww-title`（22px 品牌色粗标题，
 * 「一个词斜体强调」，用 `accent` 传入那个词）→ `.ww-sub`（13px 灰）。
 * 右侧可通过 `#aside` 挂 3D 图标。
 */
defineProps({
  /** mono 大写字距标签，如 MEMBERS' CLUB / WALLET */
  kicker: { type: String, default: '' },
  /** 衬线标题的常规部分 */
  title: { type: String, default: '' },
  /** 衬线标题的斜体强调词（跟在 title 后面） */
  accent: { type: String, default: '' },
  /** 标题下的说明文字 */
  sub: { type: String, default: '' },
  /** kicker 是否用强调色（默认灰） */
  kickerAccent: { type: Boolean, default: false },
  /** 右侧图标在标题下方时改为纵向堆叠（窄卡片场景） */
  stacked: { type: Boolean, default: false },
})
</script>

<style scoped lang="scss">
.ww-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
}

.ww-head--stacked {
  flex-direction: column;
  align-items: flex-start;
}

.ww-head__main {
  min-width: 0;
}

.ww-head__kicker {
  @include mono-label;

  color: var(--color-text-muted);
}

.ww-head__kicker--accent {
  color: var(--color-accent);
}

.ww-head__title {
  font-family: var(--font-display, var(--font-serif));
  font-size: 22px;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: 0;
  color: var(--color-primary);
}

/* 有 kicker 时标题与它留出间距；无所谓时（登录/注册这种无 kicker 的标题）
   不额外留白，避免卡片内整体下移。 */
.ww-head__kicker + .ww-head__title {
  margin-top: 8px;
}

.ww-head__sub {
  margin-top: 10px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--color-text-muted);
}

.ww-head__aside {
  flex: none;
}
</style>
