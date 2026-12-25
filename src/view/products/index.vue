<template>
  <div class="products">
    <RefBalanceCard :balance="playerInfo.amount" :promo-income="promoIncome" />

    <nav class="products__tabs" :aria-label="t('products.title')">
      <button type="button" class="products__tab products__tab--active">
        {{ t('products.tabs.products') }}
      </button>
      <button type="button" class="products__tab" @click="router.push('/my-products')">
        {{ t('products.tabs.my') }}
      </button>
    </nav>

    <div v-if="loading && !products.length" class="products__skeleton">
      <div v-for="n in 4" :key="n" class="products__skeleton-card">
        <div class="products__skeleton-media"></div>
        <div class="products__skeleton-body"><i></i><i></i><i></i></div>
      </div>
    </div>

    <WwEmpty
      v-else-if="!products.length"
      tone="green"
      :text="t('products.empty')"
      :action-text="t('common.reload')"
      @action="loadProducts"
    />

    <section v-else class="products__list">
      <article
        v-for="item in products"
        :key="item.id"
        class="products__plan"
        :class="{ 'products__plan--locked': item.unavailable }"
        @click="openProduct(item)"
      >
        <div class="products__visual">
          <img
            class="products__img"
            :src="cardImage(item)"
            :data-fallback="roomFallback(item)"
            alt=""
            @error="onImageError"
          />
        </div>

        <div class="products__body">
          <h3 class="products__name">{{ item.name }}</h3>
          <div class="products__daily">
            +{{ formatMoney(item.day_income) }}
            <small>{{ t('products.perDay') }}</small>
          </div>
          <div class="products__meta">
            <span
              >{{ t('products.duration') }}:
              <b>{{ t('products.days', { days: item.day }) }}</b></span
            >
            <span
              >{{ t('products.price') }}: <b>{{ formatMoney(item.price) }}</b></span
            >
          </div>
          <button
            type="button"
            class="products__buy"
            :class="{ 'products__buy--disabled': item.unavailable }"
            @click.stop="openProduct(item)"
          >
            {{ item.unavailable ? t('products.comingSoon') : t('products.buy') }}
          </button>
        </div>
      </article>
    </section>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { showToast } from 'vant'
import RefBalanceCard from '@/components/base/RefBalanceCard.vue'
import WwEmpty from '@/components/base/WwEmpty.vue'
import { assetUrl } from '@/utils/asset'
import { formatMoney } from '@/utils/tenant'
import { resolveProductImage } from '@/utils/imageUrl'
import { pickRoomFallback } from '@/utils/product'
import { getApiData, getProductList, mapProduct } from '@/api/product'
import { useAppStore } from '@/stores/app'
import { usePromoIncome } from '@/composables/usePromoIncome'
import { useRevisitRefresh } from '@/composables/useRevisitRefresh'

/**
 * Products (Plans tab), aligned with the reference site:
 * balance card → Products / My products segmented tabs → horizontal plan cards.
 *
 * Product list is site-level content with a 1-minute cache. Promotion income is
 * member-scoped (`queryMyTeam.totalCommission`) and refreshed on revisit.
 */
const router = useRouter()
const { t } = useI18n()
const appStore = useAppStore()

const playerInfo = computed(() => appStore.playerInfo)
const { promoIncome, loadPromoIncome } = usePromoIncome()

const products = ref([])
const loading = ref(true)

// TODO-ASSET: product fallback images are self-made SVG placeholders.
const assets = {
  roomFallbacks: [
    assetUrl('product/photo-fallback-room-1.svg'),
    assetUrl('product/photo-fallback-room-2.svg'),
    assetUrl('product/photo-fallback-room-3.svg'),
  ],
}

const roomFallback = (item) => pickRoomFallback(assets.roomFallbacks, (Number(item?.id) || 1) - 1)

const loadProducts = async () => {
  loading.value = true
  try {
    const res = await getProductList()
    const data = getApiData(res, [])
    if (Array.isArray(data)) {
      products.value = data.map((item) => mapProduct(item))
    }
  } catch {
    // Network error: keep the current list; empty state offers Reload.
  } finally {
    loading.value = false
  }
}

const cardImage = (item) => assetUrl(resolveProductImage(item.productImages)) || roomFallback(item)

const onImageError = (event) => {
  const target = event?.target
  if (!target || !(target instanceof HTMLImageElement)) return
  const fallback = target.dataset.fallback
  if (fallback && target.src !== fallback) {
    target.src = fallback
    return
  }
  target.style.display = 'none'
}

const openProduct = (item) => {
  if (item.unavailable) {
    showToast(t('products.unavailable'))
    return
  }
  router.push(`/products/${item.id}`)
}

onMounted(() => {
  loadProducts()
  void loadPromoIncome()
})

useRevisitRefresh(() => {
  loadProducts()
  void loadPromoIncome()
})
</script>

<style scoped lang="scss">
.products {
  min-height: 100vh;
  padding: 12px var(--page-pad) calc(88px + env(safe-area-inset-bottom, 0px));
}

/* ---- Products / My products segmented tabs ---- */
.products__tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  height: 55px;
  margin: 20px 0;
  overflow: hidden;
  border: 1px solid var(--color-divider);
  border-radius: 13px;
  background: var(--color-card-bg);
  box-shadow: var(--titanium-shadow);
}

.products__tab {
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-display, var(--font-serif));
  font-size: 17px;
  font-weight: 700;
  color: var(--color-primary);
}

.products__tab + .products__tab {
  border-left: 1px solid var(--color-divider);
}

.products__tab--active {
  background: var(--color-primary);
  color: var(--color-primary-foreground);
}

/* ---- Plan list ---- */
.products__list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.products__plan {
  display: grid;
  grid-template-columns: 136px 1fr;
  overflow: hidden;
  border: 1px solid var(--color-divider);
  border-radius: 12px;
  background: var(--color-card-bg);
  box-shadow: var(--titanium-shadow);
  cursor: pointer;
}

.products__plan--locked {
  opacity: 0.72;
}

.products__visual {
  min-height: 146px;
  background: var(--titanium-3);
}

.products__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.products__body {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 10px 10px 9px;
}

.products__name {
  overflow: hidden;
  font-family: var(--font-display, var(--font-serif));
  font-size: 17px;
  font-weight: 700;
  line-height: 1.25;
  color: var(--color-text);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.products__daily {
  margin-top: 3px;
  font-size: 17px;
  font-weight: 700;
  line-height: 1.2;
  /* Reference site uses #D0A934 for the daily amount; keep the brand gold. */
  color: var(--brand-amber);

  small {
    font-size: 10px;
    font-weight: 500;
    color: var(--color-text-muted);
  }
}

.products__meta {
  display: flex;
  justify-content: space-between;
  gap: 6px;
  margin-top: 6px;
  font-size: 10px;
  line-height: 1.35;
  color: var(--color-text-muted);

  b {
    display: block;
    font-size: 12px;
    font-weight: 600;
    color: var(--color-text);
    white-space: nowrap;
  }
}

.products__buy {
  height: 34px;
  margin-top: auto;
  border-radius: 6px;
  background: var(--color-primary);
  color: var(--color-primary-foreground);
  font-size: 13px;
  font-weight: 700;
}

.products__buy--disabled {
  background: var(--ink-100);
  color: var(--color-text-muted);
}

/* ---- Skeleton ---- */
.products__skeleton {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.products__skeleton-card {
  display: grid;
  grid-template-columns: 136px 1fr;
  overflow: hidden;
  border: 1px solid var(--color-divider);
  border-radius: 12px;
  background: var(--color-card-bg);
}

.products__skeleton-media {
  min-height: 146px;
  background: var(--ink-100);
  animation: var(--animate-pulse);
}

.products__skeleton-body {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px 10px;

  i {
    height: 12px;
    border-radius: 6px;
    background: var(--ink-100);
    animation: var(--animate-pulse);
  }

  i:nth-child(2) {
    width: 70%;
  }

  i:nth-child(3) {
    width: 50%;
  }
}
</style>
