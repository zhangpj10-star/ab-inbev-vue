<template>
  <div class="my-plans">
    <h1 class="my-plans__title">{{ t('products.tabs.my') }}</h1>

    <RefBalanceCard :balance="playerInfo.amount" :promo-income="promoIncome" />

    <nav class="my-plans__tabs" :aria-label="t('products.title')">
      <button type="button" class="my-plans__tab" @click="router.push('/products')">
        {{ t('products.tabs.products') }}
      </button>
      <button type="button" class="my-plans__tab my-plans__tab--active">
        {{ t('products.tabs.my') }}
      </button>
    </nav>

    <RefreshLoadList class="my-plans__list" :fetch-data="fetchData" :page-size="10">
      <template #default="{ item }">
        <article class="my-plans__card">
          <img
            class="my-plans__thumb"
            :src="cardImage(item)"
            :data-fallback="roomFallback(item)"
            alt=""
            @error="onImageError"
          />
          <div class="my-plans__body">
            <div class="my-plans__head">
              <h3 class="my-plans__name">{{ item.name }}</h3>
              <span class="my-plans__status" :class="{ 'my-plans__status--done': item.completed }">
                {{ item.completed ? t('myProduct.segments.completed') : t('myProduct.running') }}
              </span>
            </div>

            <div class="my-plans__progress-line">
              <span>{{
                t('myProduct.day', { elapsed: item.displayDays, total: item.allday })
              }}</span>
              <span>{{ item.percent }}%</span>
            </div>
            <div class="my-plans__bar" aria-hidden="true">
              <i :style="{ width: `${item.percent}%` }"></i>
            </div>

            <div class="my-plans__stats">
              <span
                >{{ t('myProduct.dailyCredit') }} <b>+{{ formatMoney(item.dayincome) }}</b></span
              >
              <span
                >{{ t('myProduct.planTotal') }} <b>{{ formatMoney(item.all_income) }}</b></span
              >
            </div>
          </div>
        </article>
      </template>

      <template #empty>
        <WwEmpty
          tone="green"
          :text="t('myProduct.empty')"
          :action-text="t('myProduct.explore')"
          @action="router.push('/products')"
        />
      </template>
    </RefreshLoadList>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import RefBalanceCard from '@/components/base/RefBalanceCard.vue'
import WwEmpty from '@/components/base/WwEmpty.vue'
import RefreshLoadList from '@/components/base/RefreshLoadList.vue'
import { assetUrl } from '@/utils/asset'
import { formatMoney, getTenantConfig } from '@/utils/tenant'
import { resolveProductImage } from '@/utils/imageUrl'
import { pickRoomFallback } from '@/utils/product'
import { elapsedDaysSince, cappedElapsedDays, isProductCompleted } from '@/utils/time'
import { getApiData, mapMyProduct, queryMyProduct } from '@/api/myProduct'
import { usePromoIncome } from '@/composables/usePromoIncome'
import { useAppStore } from '@/stores/app'

/**
 * My Products, aligned with the reference site:
 * page title → balance card → Products / My products tabs → holding cards.
 *
 * Running/Completed is still computed client-side from the site timezone; the
 * summary is fed by the first page of `queryMyProduct` (same request as the list).
 */
const router = useRouter()
const { t } = useI18n()
const appStore = useAppStore()

const playerInfo = computed(() => appStore.playerInfo)
const { promoIncome, loadPromoIncome } = usePromoIncome()

const assets = {
  roomFallbacks: [
    assetUrl('product/photo-fallback-room-1.svg'),
    assetUrl('product/photo-fallback-room-2.svg'),
    assetUrl('product/photo-fallback-room-3.svg'),
  ],
}

const timezone = getTenantConfig().timezone

const decorate = (item) => {
  const cycle = Math.floor(Number(item.allday) || 0)
  const elapsed = elapsedDaysSince(item.createtime, timezone)
  const capped = cappedElapsedDays(elapsed, cycle)
  return {
    ...item,
    elapsed,
    cycle,
    displayDays: capped,
    completed: isProductCompleted(elapsed, cycle),
    percent: cycle > 0 ? Math.min(100, Math.round((capped / cycle) * 100)) : 0,
  }
}

const fetchData = async ({ pageNum, lastId, pageSize }) => {
  const res = await queryMyProduct({ pageNum, lastId, pageSize })
  const data = getApiData(res)
  if (!data) return { list: [] }
  const rows = Array.isArray(data.productList?.list) ? data.productList.list : []
  return { list: rows.map((item, index) => decorate(mapMyProduct(item, index))) }
}

const roomFallback = (item) => pickRoomFallback(assets.roomFallbacks, Number(item?.id) || 0)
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

onMounted(() => {
  void loadPromoIncome()
})
</script>

<style scoped lang="scss">
.my-plans {
  min-height: 100vh;
  padding: 16px var(--page-pad) calc(88px + env(safe-area-inset-bottom, 0px));
}

.my-plans__title {
  margin: 0 0 12px;
  font-family: var(--font-display, var(--font-serif));
  font-size: 20px;
  font-weight: 700;
  color: var(--color-primary);
}

.my-plans__tabs {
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

.my-plans__tab {
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-display, var(--font-serif));
  font-size: 17px;
  font-weight: 700;
  color: var(--color-primary);
}

.my-plans__tab + .my-plans__tab {
  border-left: 1px solid var(--color-divider);
}

.my-plans__tab--active {
  background: var(--color-primary);
  color: var(--color-primary-foreground);
}

.my-plans__list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.my-plans__card {
  display: grid;
  grid-template-columns: 112px 1fr;
  overflow: hidden;
  border: 1px solid var(--color-divider);
  border-radius: 12px;
  background: var(--color-card-bg);
  box-shadow: var(--titanium-shadow);
}

.my-plans__thumb {
  width: 100%;
  height: 100%;
  min-height: 132px;
  object-fit: cover;
  background: var(--titanium-3);
}

.my-plans__body {
  min-width: 0;
  padding: 10px;
}

.my-plans__head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.my-plans__name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  font-family: var(--font-display, var(--font-serif));
  font-size: 17px;
  font-weight: 700;
  line-height: 1.25;
  color: var(--color-text);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.my-plans__status {
  flex: none;
  padding: 3px 8px;
  border-radius: 5px;
  background: var(--color-accent-surface);
  color: var(--color-accent);
  font-size: 10px;
  font-weight: 600;
}

.my-plans__status--done {
  background: var(--floor-3-tint);
  color: var(--color-status-success);
}

.my-plans__progress-line {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  margin-top: 10px;
  font-size: 10px;
  color: var(--color-text-muted);
}

.my-plans__bar {
  height: 5px;
  margin-top: 5px;
  overflow: hidden;
  border-radius: 3px;
  background: var(--ink-100);

  i {
    display: block;
    height: 100%;
    border-radius: 3px;
    background: var(--color-primary);
  }
}

.my-plans__stats {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-top: 8px;
  font-size: 10px;
  color: var(--color-text-muted);

  b {
    color: var(--color-text);
    font-size: 12px;
    font-weight: 600;
  }
}
</style>
