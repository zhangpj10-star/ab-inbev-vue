<template>
  <div class="detail">
    <!-- 加载态：hero 骨架 + 两块内容骨架 -->
    <div v-if="loadState === 'loading'" class="detail__skeleton">
      <div class="detail__skeleton-hero"></div>
      <div class="detail__skeleton-lines">
        <div class="detail__skeleton-line detail__skeleton-line--short"></div>
        <div class="detail__skeleton-line"></div>
        <div class="detail__skeleton-line detail__skeleton-line--short"></div>
      </div>
    </div>

    <!-- id 不在列表（被禁用/下线/数据过期）：空态 + 回列表 -->
    <div v-else-if="!product" class="detail__missing">
      <WwEmpty
        tone="orange"
        :text="t('products.detail.unavailable')"
        :action-text="t('products.detail.backToList')"
        @action="router.replace('/products')"
      />
    </div>

    <template v-else>
      <!-- hero：产品图 + 返回钮 + 左下序号徽标与产品名 -->
      <div class="detail__hero">
        <img
          class="detail__hero-img"
          :src="heroImage"
          :data-fallback="roomFallback"
          alt=""
          @error="onImageError"
        />
        <WwBackButton
          class="detail__back"
          variant="media"
          :label="t('common.back')"
          fallback="/products"
        />
        <span class="detail__hero-badge">
          <i class="detail__hero-floor" :style="floorStyle">L{{ product.floor }}</i>
          {{ product.name }}
        </span>
      </div>

      <div class="detail__body">
        <WwSectionHead :kicker="t('products.detail.kicker')" :title="product.name" />

        <!-- Daily credit 大号 + ROI chip + 三列数字 -->
        <WwCard class="detail__daily" radius="xl">
          <div class="detail__daily-top">
            <div class="detail__daily-main">
              <div class="detail__daily-label">{{ t('products.detail.dailyCredit') }}</div>
              <div class="detail__daily-amount">+{{ formatMoney(product.day_income) }}</div>
              <div class="detail__daily-sub">{{ t('products.detail.oneCreditEvery') }}</div>
            </div>
            <span v-if="roi !== null" class="detail__roi">
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M4 17.5 10 11l3.5 3.5L20 8"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
                <path
                  d="M15.5 8H20v4.5"
                  stroke="currentColor"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
              {{ t('products.detail.roi', { percent: roi }) }}
            </span>
          </div>

          <div class="detail__triptych">
            <div class="detail__cell">
              <span>{{ t('products.numbers.price') }}</span>
              <em>{{ formatMoney(product.price) }}</em>
            </div>
            <div class="detail__cell">
              <span>{{ t('products.numbers.term') }}</span>
              <em>{{ t('products.days', { days: product.day }) }}</em>
              <!-- 环形装饰：周期用（截图里 Term 右侧的橙色圆环） -->
              <svg class="detail__ring" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <circle cx="10" cy="10" r="8" stroke="currentColor" stroke-width="3" />
                <path
                  d="M10 2a8 8 0 0 1 6.9 4"
                  stroke="var(--color-accent)"
                  stroke-width="3"
                  stroke-linecap="round"
                />
              </svg>
            </div>
            <div class="detail__cell">
              <span>{{ t('products.numbers.totalCreditsLabel') }}</span>
              <em>{{ totalIncomeLabel }}</em>
            </div>
          </div>
        </WwCard>

        <!-- What you'll have collected：7 / 15 / 周期 三档里程碑 -->
        <WwCard class="detail__card" radius="xl">
          <div class="detail__card-head">
            <div>
              <h3 class="detail__card-title">{{ t('products.detail.collectedTitle') }}</h3>
              <p class="detail__card-sub">{{ t('products.detail.collectedSub') }}</p>
            </div>
            <!-- TODO-ASSET: 增长柱 3D 图标（自制 SVG 占位，待替换为渲染图，见 doc/assets-pending.md） -->
            <img class="detail__card-icon" :src="assets.chart" alt="" aria-hidden="true" />
          </div>
          <div class="detail__milestones">
            <div v-for="milestone in milestones" :key="milestone.days" class="detail__milestone">
              <em>+{{ formatMoney(milestone.amount.toFixed(2)) }}</em>
              <span>{{ t('products.days', { days: milestone.days }) }}</span>
            </div>
          </div>
        </WwCard>

        <!-- How your credits arrive -->
        <WwCard class="detail__card" radius="xl">
          <div class="detail__card-head">
            <h3 class="detail__card-title">{{ t('products.detail.arriveTitle') }}</h3>
            <!-- TODO-ASSET: 沙漏 3D 图标（自制 SVG 占位，待替换为渲染图，见 doc/assets-pending.md） -->
            <img class="detail__card-icon" :src="assets.hourglass" alt="" aria-hidden="true" />
          </div>
          <ul class="detail__arrive">
            <li>{{ t('products.detail.arrive.every') }}</li>
            <li>
              {{
                t('products.detail.arrive.eachTime', { amount: formatMoney(product.day_income) })
              }}
            </li>
            <li>{{ t('products.detail.arrive.payouts', { count: product.day }) }}</li>
            <li>{{ t('products.detail.arrive.total', { amount: totalIncomeLabel }) }}</li>
            <li class="detail__arrive-end">
              {{ t('products.detail.arrive.completes', { days: product.day }) }}
            </li>
          </ul>
        </WwCard>

        <!-- What's included：用可得事实生成（日收益 / 周期 / 档位） -->
        <WwCard class="detail__card" radius="xl">
          <h3 class="detail__card-title">{{ t('products.detail.includedTitle') }}</h3>
          <div class="detail__chips">
            <span class="detail__chip">{{ t('products.detail.chips.daily') }}</span>
            <span class="detail__chip">{{
              t('products.detail.chips.term', { days: product.day })
            }}</span>
            <span class="detail__chip">
              {{ t('products.detail.chips.floor', { band: bandTitle }) }}
            </span>
          </div>
        </WwCard>

        <!-- About this plan：静态 i18n 模板 + 字段插值（无富文本字段，§4.4.6） -->
        <WwCard class="detail__card" radius="xl">
          <h3 class="detail__card-title">{{ t('products.detail.aboutTitle') }}</h3>
          <p class="detail__about-p">
            {{
              t('products.detail.aboutIntro', {
                term: product.day,
                total: totalIncomeLabel,
              })
            }}
          </p>
          <p class="detail__about-p detail__about-p--muted">
            {{ t(`products.detail.aboutNarratives.${bandKey}`, { brand: brandName }) }}
          </p>
          <h4 class="detail__about-h">{{ t('products.detail.aboutFloorTitle') }}</h4>
          <ul class="detail__about-list">
            <li>{{ t('products.detail.aboutBullet1') }}</li>
            <li>{{ t('products.detail.aboutBullet2') }}</li>
            <li>{{ t('products.detail.aboutBullet3') }}</li>
          </ul>
          <h4 class="detail__about-h">{{ t('products.detail.aboutMadeForTitle') }}</h4>
          <p class="detail__about-p">{{ t('products.detail.aboutMadeFor') }}</p>
        </WwCard>
      </div>

      <!-- 底部粘性提交条 -->
      <div class="detail__bar">
        <div class="detail__bar-price">
          <span>{{ t('products.detail.planPrice') }}</span>
          <em>{{ formatMoney(product.price) }}</em>
        </div>
        <WwPillButton
          class="detail__bar-btn"
          :block="false"
          :disabled="product.unavailable"
          :loading="submitting"
          @click="submit"
        >
          {{
            product.unavailable ? t('products.detail.unavailableShort') : t('products.detail.buy')
          }}
        </WwPillButton>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import WwSectionHead from '@/components/base/WwSectionHead.vue'
import WwCard from '@/components/base/WwCard.vue'
import WwPillButton from '@/components/base/WwPillButton.vue'
import WwBackButton from '@/components/base/WwBackButton.vue'
import WwEmpty from '@/components/base/WwEmpty.vue'
import { assetUrl } from '@/utils/asset'
import { resolveBrandName } from '@/theme/skinContext'
import { formatMoney } from '@/utils/tenant'
import { resolveProductImage } from '@/utils/imageUrl'
import {
  calcRoiPercent,
  mapProduct,
  pickRoomFallback,
  resolveMilestones,
  resolveTotalIncome,
} from '@/utils/product'
import { getApiData, getProductList, isApiSuccess, purchaseProduct } from '@/api/product'
import { bandOf } from '@/constants/productBands'
import { useSubmitGuard } from '@/composables/useSubmitGuard'
import { useAppStore } from '@/stores/app'

/**
 * 产品详情（规划书 §4.4.6）。
 *
 * - 全部字段来自 `getProductList`（1 分钟缓存）按 id 查找，**没有详情接口**；
 * - 不做 keep-alive（§9-H3）：每次进入按 id 重新取，id 失效给空态；
 * - ROI 是前端计算（`total/price`，见 utils/product.js）；里程碑 7/15/周期
 *   也由前端推算；
 * - 购买提交形态 = 真实客户端：`productId` 发**字符串**（§5.2、10.2 契约）；
 *   成功后 `invalidatePlayerInfo()` + 失效我的产品汇总 + 跳 /my-products。
 */
const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const brandName = resolveBrandName()
const appStore = useAppStore()

// TODO-ASSET: 3D 图标与产品图兜底都是自制 SVG 占位，待替换为渲染图（清单见 doc/assets-pending.md）
const assets = {
  chart: assetUrl('products/icon-chart-3d.svg'),
  hourglass: assetUrl('products/icon-hourglass-3d.svg'),
  // 三张兜底房间图按 L 序号轮换（§8.2），与列表页取图规则一致。
  roomFallbacks: [
    assetUrl('product/photo-fallback-room-1.svg'),
    assetUrl('product/photo-fallback-room-2.svg'),
    assetUrl('product/photo-fallback-room-3.svg'),
  ],
}

const product = ref(null)
/** loading / ready / missing */
const loadState = ref('loading')

const totalIncome = computed(() => (product.value ? resolveTotalIncome(product.value) : 0))
/**
 * 展示用的合计收益：后端投影值是字符串（"6000.00"），原样展示保小数位；
 * 只有缺失时才用前端算出来的数字（不再补零，诚实展示）。
 */
const totalIncomeLabel = computed(() => {
  const raw = product.value?.total_income
  const hasRaw = raw != null && String(raw).trim() !== '' && Number(raw) > 0
  return formatMoney(hasRaw ? raw : String(totalIncome.value))
})
const roi = computed(() =>
  product.value ? calcRoiPercent(product.value.price, totalIncome.value) : null,
)
const milestones = computed(() => (product.value ? resolveMilestones(product.value) : []))
const bandKey = computed(() => bandOf(product.value?.price)?.key || 'essential')
const bandTitle = computed(() => t(`products.bands.${bandKey.value}.title`))

/** 本产品的兜底房间图（按 L 序号轮换）。 */
const roomFallback = computed(() =>
  pickRoomFallback(assets.roomFallbacks, (product.value?.floor || 1) - 1),
)

const heroImage = computed(() => {
  const resolved = assetUrl(resolveProductImage(product.value?.productImages))
  return resolved || roomFallback.value
})

const floorStyle = computed(() => ({ background: `var(--floor-${product.value?.floor || 1})` }))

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

const load = async () => {
  loadState.value = 'loading'
  try {
    const res = await getProductList()
    const data = getApiData(res, [])
    const id = String(route.params.id)
    const mapped = Array.isArray(data)
      ? data.map((item, index) => ({ ...mapProduct(item), floor: (index % 6) + 1 }))
      : []
    product.value = mapped.find((item) => item.id === id) || null
    loadState.value = product.value ? 'ready' : 'missing'
  } catch {
    product.value = null
    loadState.value = 'missing'
  }
}

const { submitting, submit } = useSubmitGuard(async () => {
  if (!product.value || product.value.unavailable) return
  try {
    const res = await purchaseProduct(product.value.id)
    if (isApiSuccess(res)) {
      // 买完余额就变了，而余额不在这一屏 → 标记过期，下一次导航重新取。
      appStore.invalidatePlayerInfo()
      router.replace('/my-products')
    }
    // 非 200（含 1014 余额不足）：拦截器已按错误码 toast，这里不重复提示。
  } catch {
    /* 网络异常：留在当前页，拦截器已体现失败 */
  }
})

onMounted(load)
</script>

<style scoped lang="scss">
.detail {
  min-height: 100vh;
  padding-bottom: calc(118px + env(safe-area-inset-bottom, 0px));
}

/* ---- 骨架 ---- */
.detail__skeleton {
  padding: 0 var(--page-pad);
}

.detail__skeleton-hero {
  height: 300px;
  margin: 0 calc(-1 * var(--page-pad));
  background: var(--ink-100);
  animation: var(--animate-pulse);
}

.detail__skeleton-lines {
  margin-top: 24px;
}

.detail__skeleton-line {
  height: 18px;
  margin-top: 12px;
  border-radius: var(--radius-full);
  background: var(--ink-100);
  animation: var(--animate-pulse);
}

.detail__skeleton-line--short {
  width: 55%;
}

.detail__missing {
  padding: 80px var(--page-pad);
}

/* ---- hero ---- */
.detail__hero {
  position: relative;
  aspect-ratio: 1 / 1;
  max-height: 400px;
  background: var(--titanium-3);
  border-radius: 0 0 var(--radius-lg) var(--radius-lg);
  overflow: hidden;
}

.detail__hero-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.detail__back {
  position: absolute;
  top: calc(14px + env(safe-area-inset-top, 0px));
  left: 14px;
}

.detail__hero-badge {
  position: absolute;
  left: 14px;
  bottom: 14px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  max-width: calc(100% - 28px);
  height: 36px;
  padding: 0 16px 0 4px;
  border-radius: var(--radius-full);
  background: var(--color-on-media-chip);
  backdrop-filter: blur(6px);
  color: var(--color-primary-foreground);
  font-size: 14px;
  font-weight: 600;
  @include ellipsis;
}

.detail__hero-floor {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  font-size: 12px;
  font-style: normal;
  font-weight: 700;
}

/* ---- 正文 ---- */
.detail__body {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding: 0 var(--page-pad);
}

.detail__body :deep(.ww-head) {
  margin-top: 18px;
}

/* Daily credit 卡 */
.detail__daily {
  box-shadow: none;
}

.detail__daily-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.detail__daily-main {
  min-width: 0;
}

.detail__daily-label {
  font-size: 14px;
  color: var(--color-text-muted);
}

.detail__daily-amount {
  margin-top: 6px;
  font-size: 38px;
  font-weight: 600;
  line-height: 1.1;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  color: var(--color-status-success);
}

.detail__daily-sub {
  margin-top: 10px;
  font-size: 13px;
  color: var(--color-text-muted);
}

.detail__roi {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  height: 30px;
  padding: 0 12px;
  border-radius: var(--radius-full);
  background: var(--floor-3-tint);
  color: var(--color-status-success);
  font-size: 13px;
  font-weight: 600;

  svg {
    width: 15px;
    height: 15px;
  }
}

.detail__triptych {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-top: 18px;
}

.detail__cell {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
  padding: 10px 12px;
  border-radius: var(--radius-md);
  background: var(--titanium-2);

  span {
    font-size: 11px;
    color: var(--color-text-muted);
    @include ellipsis;
  }

  em {
    font-style: normal;
    font-size: 15px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: var(--color-text);
    @include ellipsis;
  }
}

.detail__ring {
  position: absolute;
  top: 9px;
  right: 10px;
  width: 18px;
  height: 18px;
  color: var(--color-accent-light);
}

/* 通用内容卡 */
.detail__card-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.detail__card-title {
  font-size: 17px;
  font-weight: 700;
  color: var(--color-text);
}

.detail__card-sub {
  margin-top: 4px;
  font-size: 12.5px;
  color: var(--color-text-muted);
}

.detail__card-icon {
  flex: none;
  width: 44px;
  height: 44px;
  object-fit: contain;
}

/* 里程碑 */
.detail__milestones {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
  margin-top: 16px;
}

.detail__milestone {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 12px 6px;
  border-radius: var(--radius-md);
  background: var(--titanium-2);

  em {
    font-style: normal;
    font-size: 15px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    color: var(--color-text);
  }

  span {
    font-size: 12px;
    color: var(--color-text-muted);
  }
}

/* How your credits arrive */
.detail__arrive {
  margin-top: 14px;

  li {
    padding: 11px 0;
    font-size: 14px;
    color: var(--color-text);
    border-top: 1px solid var(--color-divider);
  }

  li:first-child {
    border-top: 0;
  }
}

.detail__arrive-end {
  color: var(--color-text-muted) !important;
  font-size: 13px !important;
}

/* What's included */
.detail__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
}

.detail__chip {
  display: inline-flex;
  align-items: center;
  height: 34px;
  padding: 0 14px;
  border-radius: var(--radius-full);
  background: var(--color-accent-surface);
  color: var(--color-accent-dark);
  font-size: 13px;
  font-weight: 500;
}

/* About */
.detail__about-p {
  margin-top: 12px;
  font-size: 14px;
  line-height: 1.65;
  color: var(--color-text);
}

.detail__about-p--muted {
  color: var(--color-text-muted);
}

.detail__about-h {
  margin-top: 16px;
  font-size: 15px;
  font-weight: 700;
  color: var(--color-text);
}

.detail__about-list {
  margin-top: 8px;

  li {
    position: relative;
    padding: 4px 0 4px 16px;
    font-size: 14px;
    line-height: 1.6;
    color: var(--color-text);

    &::before {
      content: '';
      position: absolute;
      left: 2px;
      top: 13px;
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background: var(--color-accent);
    }
  }
}

/* ---- 底部粘性条 ---- */
.detail__bar {
  position: fixed;
  left: max(0px, calc((100vw - var(--content-max)) / 2));
  right: max(0px, calc((100vw - var(--content-max)) / 2));
  bottom: 0;
  z-index: 90;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 12px var(--page-pad) calc(12px + env(safe-area-inset-bottom, 0px));
  background: var(--color-card-bg);
  border-top: 1px solid var(--titanium-edge);
  box-shadow: 0 -12px 30px -20px rgba(74, 56, 30, 0.22);
}

.detail__bar-price {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;

  span {
    font-size: 12px;
    color: var(--color-text-muted);
  }

  em {
    font-style: normal;
    font-size: 20px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    color: var(--color-text);
    @include ellipsis;
  }
}

.detail__bar-btn {
  flex: none;
  min-width: 180px;
}
</style>
