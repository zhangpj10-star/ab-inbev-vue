<template>
  <div class="home">
    <!-- Reference-style thin brand bar -->
    <header class="home__bar">
      <span class="home__brand">{{ brandName }}</span>
      <span class="home__phone">{{ dialCodeLabel }} {{ playerPhone }}</span>
    </header>

    <!-- Site banner (1-minute cached; falls back to the skin's check-in art) -->
    <section v-if="bannerImage" class="home__banner">
      <img class="home__banner-img" :src="bannerImage" alt="" />
    </section>

    <!-- Active actions -->
    <section class="home__active">
      <h2 class="home__section-title">{{ t('home.sections.active') }}</h2>
      <div class="home__actions">
        <button
          v-for="action in actions"
          :key="action.key"
          type="button"
          class="home__action"
          @click="go(action.to)"
        >
          <span class="home__action-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <template v-if="action.key === 'recharge'">
                <rect
                  x="3.5"
                  y="5.5"
                  width="17"
                  height="13"
                  rx="2.4"
                  stroke="currentColor"
                  stroke-width="1.8"
                />
                <path d="M3.5 10h17" stroke="currentColor" stroke-width="1.8" />
                <circle cx="16.5" cy="15.5" r="2.2" stroke="currentColor" stroke-width="1.6" />
                <path
                  d="M16.5 14.2v2.6M15.2 15.5h2.6"
                  stroke="currentColor"
                  stroke-width="1.6"
                  stroke-linecap="round"
                />
              </template>
              <template v-else-if="action.key === 'withdraw'">
                <path
                  d="M12 16V4M8 8l4-4 4 4"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
                <path
                  d="M6 11H4v9h16v-9h-2"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </template>
              <template v-else-if="action.key === 'checkIn'">
                <rect
                  x="4"
                  y="5.5"
                  width="16"
                  height="14.5"
                  rx="2.4"
                  stroke="currentColor"
                  stroke-width="1.8"
                />
                <path
                  d="M8 3.5v4M16 3.5v4M4 10h16"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                />
                <path
                  d="m9.2 15 2 2 3.8-4.2"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </template>
              <template v-else-if="action.key === 'service'">
                <path
                  d="M4 14v-3a8 8 0 0 1 16 0v3"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                />
                <path
                  d="M4 13.5a2 2 0 0 1 2 2V17H5a2 2 0 0 1-2-2v-1.5ZM20 13.5a2 2 0 0 0-2 2V17h1a2 2 0 0 0 2-2v-1.5Z"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linejoin="round"
                />
                <path
                  d="M17 18c-1 2-3 3-6 3"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linecap="round"
                />
              </template>
              <template v-else-if="action.key === 'myProducts'">
                <rect
                  x="4"
                  y="6.5"
                  width="16"
                  height="13"
                  rx="2"
                  stroke="currentColor"
                  stroke-width="1.8"
                />
                <path
                  d="M8 6.5V4.5h8v2M4 11h16"
                  stroke="currentColor"
                  stroke-width="1.8"
                  stroke-linejoin="round"
                />
                <path d="M9 15h6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" />
              </template>
              <template v-else>
                <ellipse cx="12" cy="7" rx="6" ry="3" stroke="currentColor" stroke-width="1.8" />
                <path
                  d="M6 7v5c0 1.7 2.7 3 6 3s6-1.3 6-3V7M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"
                  stroke="currentColor"
                  stroke-width="1.8"
                />
              </template>
            </svg>
          </span>
          <span class="home__action-label">{{ action.label }}</span>
          <svg class="home__action-arrow" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="m9 6 6 6-6 6"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </div>
    </section>

    <!-- Products carousel -->
    <section v-if="homeProducts.length" class="home__products">
      <div class="home__section-row">
        <h2 class="home__section-title">{{ t('home.sections.products') }}</h2>
        <button type="button" class="home__view-all" @click="go('/products')">
          {{ t('home.products.viewAll') }}
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="m9 6 6 6-6 6"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </div>

      <div class="home__product-scroll">
        <article
          v-for="item in homeProducts"
          :key="item.id"
          class="home__product"
          @click="openProduct(item)"
        >
          <img class="home__product-img" :src="cardImage(item)" alt="" />
          <span class="home__product-scrim" aria-hidden="true"></span>
          <div class="home__product-body">
            <h3 class="home__product-name">{{ item.name }}</h3>
            <div class="home__product-daily">
              +{{ formatMoney(item.day_income) }}
              <small>{{ t('home.products.perDay') }}</small>
            </div>
            <div class="home__product-meta">
              <span
                >{{ t('home.products.duration') }}:
                <b>{{ t('products.days', { days: item.day }) }}</b></span
              >
              <span
                >{{ t('home.products.price') }}: <b>{{ formatMoney(item.price) }}</b></span
              >
            </div>
            <button type="button" class="home__product-buy" @click.stop="openProduct(item)">
              {{ t('home.products.buy') }}
            </button>
          </div>
        </article>
      </div>
    </section>

    <!-- Announcement modal（classify=1；切回首页再弹，见 useProductNotice） -->
    <AnnouncementModal
      v-model:show="showOverlay"
      :html="noticeHtml"
      :items="homePageCustomerServiceList"
      @open-service="openCustomerServiceLink"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import AnnouncementModal from '@/components/home/AnnouncementModal.vue'
import { assetUrl } from '@/utils/asset'
import { formatDialCode, formatMoney, getTenantConfig } from '@/utils/tenant'
import { resolveBrandName } from '@/theme/skinContext'
import { useAppStore } from '@/stores/app'
import { useProductNotice } from '@/composables/useProductNotice'
import { useHomeCustomerService } from '@/composables/useHomeCustomerService'
import { useRevisitRefresh } from '@/composables/useRevisitRefresh'
import {
  getApiData,
  getProductList,
  mapProduct,
  pickBannerImage,
  queryBannerInfo,
} from '@/api/product'
import { resolveBannerImage, resolveProductImage } from '@/utils/imageUrl'

/**
 * Home (Today tab), aligned with the reference site (ab-inbev.my):
 * thin brand bar → banner → 2-column active grid → horizontal product strip.
 *
 * Data rules are inherited: banner and product list are site-level content with
 * a 1-minute cache; announcement + customer service are also site-level. The
 * active grid reads the member feature flags so check-in / daily salary entries
 * appear only when the site has configured them.
 */
const router = useRouter()
const { t } = useI18n()
const appStore = useAppStore()

const brandName = resolveBrandName()
const playerInfo = computed(() => appStore.playerInfo)
const playerPhone = computed(() => playerInfo.value.moblie)
const dialCodeLabel = computed(() =>
  formatDialCode(playerInfo.value.moblie_qu || getTenantConfig().dialCode),
)

const fallbackBanner = assetUrl('home/photo-checkin-card.jpg')
const bannerRemote = ref('')
const bannerImage = computed(() => bannerRemote.value || fallbackBanner)

const homeProducts = ref([])

const actions = computed(() => {
  const items = [
    { key: 'recharge', label: t('home.actions.recharge'), to: '/recharge' },
    { key: 'withdraw', label: t('home.actions.withdraw'), to: '/withdraw' },
    { key: 'checkIn', label: t('home.actions.checkIn'), to: '/check-in' },
    { key: 'service', label: t('home.actions.service'), to: '/concierge' },
    { key: 'myProducts', label: t('home.actions.myProducts'), to: '/my-products' },
  ]
  if (appStore.dailySalaryEnabled) {
    items.push({ key: 'salary', label: t('home.actions.salary'), to: '/daily-salary' })
  }
  return items
})

const go = (to) => router.push(to)

const loadBanner = async () => {
  try {
    const res = await queryBannerInfo(1)
    bannerRemote.value = assetUrl(resolveBannerImage(pickBannerImage(getApiData(res))))
  } catch {
    bannerRemote.value = ''
  }
}

const loadHomeProducts = async () => {
  try {
    const res = await getProductList()
    const data = getApiData(res, [])
    if (Array.isArray(data)) {
      homeProducts.value = data
        .map((item) => mapProduct(item))
        .filter((item) => !item.unavailable)
        .slice(0, 3)
    }
  } catch {
    // Keep the current list; the empty section simply does not render.
  }
}

const cardImage = (item) => {
  const resolved = assetUrl(resolveProductImage(item.productImages))
  return resolved || fallbackBanner
}

const openProduct = (item) => {
  if (item.unavailable) return
  router.push(`/products/${item.id}`)
}

/* ---- Announcement + customer service (site-level, 1-minute cache) ---- */
const { showOverlay, noticeHtml, loadNotice, reopenNotice } = useProductNotice()
const { homePageCustomerServiceList, loadHomePageCustomerService, openCustomerServiceLink } =
  useHomeCustomerService()

onMounted(() => {
  loadNotice()
  loadHomePageCustomerService()
  loadBanner()
  loadHomeProducts()
  void appStore.loadMineFeatureFlags()
})

useRevisitRefresh(() => {
  loadHomeProducts()
  reopenNotice()
})
</script>

<style scoped lang="scss">
.home {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  padding: 0 var(--page-pad) calc(88px + env(safe-area-inset-bottom, 0px));
}

/* ---- Thin brand bar ---- */
.home__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  height: 46px;
  /* Reference header sits on the page grid with the same side margin as the
     banner / action cards (368px wide at a 390px viewport). */
  margin: 0 0 8px;
  padding: 0 14px;
  background: var(--color-primary);
  color: var(--color-primary-foreground);
}

.home__brand {
  font-family: var(--font-display, var(--font-serif));
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.01em;
}

.home__phone {
  font-size: 13px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  opacity: 0.95;
}

/* ---- Banner ---- */
.home__banner {
  width: 100%;
  overflow: hidden;
  border-radius: var(--radius-lg);
  box-shadow: var(--titanium-shadow);
  aspect-ratio: 368 / 164;
  background: var(--titanium-3);
}

.home__banner-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* ---- Section titles ---- */
.home__section-title {
  margin: 18px 0 10px;
  font-family: var(--font-display, var(--font-serif));
  font-size: 20px;
  font-weight: 700;
  line-height: 1.2;
  color: var(--color-primary);
}

.home__section-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.home__view-all {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  font-size: 12px;
  font-weight: 600;
  color: var(--color-text-muted);

  svg {
    width: 15px;
    height: 15px;
  }
}

/* ---- Active actions ---- */
.home__actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.home__action {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 61px;
  padding: 7px 8px;
  border: 1px solid var(--color-divider);
  border-radius: 10px;
  background: var(--color-primary);
  box-shadow: var(--titanium-shadow);
  color: var(--color-primary-foreground);
  text-align: left;
}

.home__action-icon {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;

  svg {
    width: 24px;
    height: 24px;
  }
}

.home__action-label {
  flex: 1;
  min-width: 0;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.25;
}

.home__action-arrow {
  flex: none;
  width: 15px;
  height: 15px;
  opacity: 0.9;
}

/* ---- Product strip ---- */
.home__products {
  padding-bottom: 4px;
}

.home__product-scroll {
  display: flex;
  gap: 10px;
  margin: 0 calc(var(--page-pad) * -1);
  padding: 0 var(--page-pad) 4px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;

  @include hide-scrollbar;
}

.home__product {
  position: relative;
  flex: 0 0 88%;
  aspect-ratio: 368 / 157;
  overflow: hidden;
  border-radius: var(--radius-md);
  background: var(--night-1);
  box-shadow: var(--titanium-shadow);
  scroll-snap-align: start;
  color: var(--color-primary-foreground);
}

.home__product-img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.home__product-scrim {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(3, 17, 11, 0.02) 25%, rgba(3, 17, 11, 0.82) 100%);
}

.home__product-body {
  position: absolute;
  left: 12px;
  right: 12px;
  bottom: 10px;
}

.home__product-name {
  font-family: var(--font-display, var(--font-serif));
  font-size: 20px;
  font-weight: 700;
  line-height: 1.2;
  color: #fff;
}

.home__product-daily {
  margin-top: 2px;
  font-size: 18px;
  font-weight: 700;
  color: var(--brand-yellow);

  small {
    font-size: 11px;
    font-weight: 500;
    opacity: 0.9;
  }
}

.home__product-meta {
  display: flex;
  gap: 12px;
  margin-top: 3px;
  font-size: 11px;
  color: rgba(255, 255, 255, 0.85);

  b {
    color: #fff;
    font-weight: 600;
  }
}

.home__product-buy {
  height: 30px;
  margin-top: 8px;
  padding: 0 24px;
  border: 1px solid rgba(255, 255, 255, 0.8);
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.06);
  color: #fff;
  font-size: 13px;
  font-weight: 600;
}
</style>
