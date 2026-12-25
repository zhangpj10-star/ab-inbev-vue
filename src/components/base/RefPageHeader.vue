<template>
  <header class="ref-page-head">
    <button type="button" class="ref-page-head__back" :aria-label="label" @click="goBack">
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M14.5 6 8.5 12l6 6"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>
    <h1 class="ref-page-head__title">{{ title }}</h1>
  </header>
</template>

<script setup>
import { useRouter } from 'vue-router'

/**
 * Reference-style secondary page header: full-width primary bar, centred title
 * and a white back arrow. Pages with their own page padding use it with a
 * negative horizontal margin (the component does that itself).
 */
const props = defineProps({
  title: { type: String, default: '' },
  label: { type: String, default: 'Back' },
  fallback: { type: String, default: '/home' },
})

const router = useRouter()

const goBack = () => {
  if (window.history.length > 1) {
    router.back()
    return
  }
  router.replace(props.fallback)
}
</script>

<style scoped lang="scss">
.ref-page-head {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  height: 50px;
  margin: 0 calc(var(--page-pad) * -1);
  background: var(--color-primary);
  color: var(--color-primary-foreground);
}

.ref-page-head__back {
  position: absolute;
  left: var(--page-pad);
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  color: var(--color-primary-foreground);

  svg {
    width: 22px;
    height: 22px;
  }
}

.ref-page-head__title {
  max-width: 70%;
  overflow: hidden;
  font-family: var(--font-display, var(--font-serif));
  font-size: 17px;
  font-weight: 700;
  line-height: 1.2;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
