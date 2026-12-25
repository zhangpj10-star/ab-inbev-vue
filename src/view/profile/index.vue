<template>
  <div class="profile">
    <header class="profile__header">
      <img class="profile__logo" :src="logoSrc" :alt="brandName" />
      <span class="profile__phone">{{ dialCodeLabel }} {{ playerPhone }}</span>
    </header>

    <RefBalanceCard :balance="playerInfo.amount" :promo-income="promoIncome" />

    <!-- Four record shortcuts, one white card with thin separators -->
    <nav class="profile__quick">
      <button
        v-for="item in quickItems"
        :key="item.key"
        type="button"
        class="profile__quick-item"
        @click="router.push(item.to)"
      >
        <span class="profile__quick-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <path
              :d="item.path"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </span>
        <span class="profile__quick-label">{{ item.label }}</span>
      </button>
    </nav>

    <!-- My products + App -->
    <nav class="profile__utility">
      <button type="button" class="profile__utility-item" @click="router.push('/my-products')">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M4 7h16v12H4zM8 7V5h8v2M4 11h16"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linejoin="round"
          />
        </svg>
        <span>{{ t('profile.quick.myPlans') }}</span>
      </button>
      <button type="button" class="profile__utility-item" @click="router.push('/app-download')">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 4v10m0 0 4-4m-4 4-4-4M5 18h14"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        <span>{{ t('profile.settings.download') }}</span>
      </button>
    </nav>

    <!-- Activities / Services -->
    <section v-for="group in groups" :key="group.key" class="profile__group">
      <h2 class="profile__group-title">{{ group.title }}</h2>
      <div class="profile__rows">
        <button
          v-for="row in group.rows"
          :key="row.key"
          type="button"
          class="profile__row"
          @click="router.push(row.to)"
        >
          <span class="profile__row-icon">
            <img :src="row.icon" alt="" aria-hidden="true" />
          </span>
          <span class="profile__row-label">{{ row.label }}</span>
          <svg class="profile__row-chevron" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="m9.5 6 6 6-6 6"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </div>
    </section>

    <button type="button" class="profile__logout" @click="confirmLogout">
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M14 4.5H7.5A1.5 1.5 0 0 0 6 6v12a1.5 1.5 0 0 0 1.5 1.5H14"
          stroke="currentColor"
          stroke-width="1.75"
          stroke-linecap="round"
        />
        <path
          d="m16 8.5 3.5 3.5L16 15.5M19 12h-8.5"
          stroke="currentColor"
          stroke-width="1.75"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      {{ t('profile.settings.logout') }}
    </button>
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import RefBalanceCard from '@/components/base/RefBalanceCard.vue'
import { formatDialCode, getTenantConfig } from '@/utils/tenant'
import { resolveBrandName } from '@/theme/skinContext'
import { siteLogoSrc } from '@/utils/siteLogo'
import { useAppStore } from '@/stores/app'
import { usePromoIncome } from '@/composables/usePromoIncome'
import { useMineMenu } from '@/composables/useMineMenu'
import { useLogout } from '@/composables/useLogout'
import { useRevisitRefresh } from '@/composables/useRevisitRefresh'

/**
 * Account tab, aligned with the reference site:
 * logo + phone → balance card → record shortcuts → My products/App → services → logout.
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
const logoSrc = computed(() => siteLogoSrc())

const { promoIncome, loadPromoIncome } = usePromoIncome()
const { activityItems, serviceItems } = useMineMenu()
const { confirmLogout } = useLogout()

const quickItems = [
  {
    key: 'bank',
    label: t('profile.quick.bankCard'),
    to: '/bank-card',
    path: 'M4 8h16v10H4zM4 12h16M7 16h3',
  },
  {
    key: 'balance',
    label: t('profile.quick.balanceRecords'),
    to: '/fund-flow',
    path: 'M5 5h14v14H5zM8 9h8M8 13h8M8 17h5',
  },
  {
    key: 'recharge',
    label: t('profile.quick.rechargeRecords'),
    to: '/recharge-history',
    path: 'M4 6h16v12H4zM4 10h16M8 15h4',
  },
  {
    key: 'withdraw',
    label: t('profile.quick.withdrawRecords'),
    to: '/withdraw-history',
    path: 'M4 6h16v12H4zM8 15h8M12 9v4m-2-2 2 2 2-2',
  },
]

const groups = computed(() =>
  [
    { key: 'activities', title: t('profile.activities.title'), rows: activityItems.value },
    { key: 'services', title: t('profile.services.title'), rows: serviceItems.value },
  ].filter((group) => group.rows.length > 0),
)

onMounted(() => {
  void loadPromoIncome()
})

useRevisitRefresh(() => {
  void loadPromoIncome()
})
</script>

<style scoped lang="scss">
.profile {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 100vh;
  padding: 14px var(--page-pad) calc(88px + env(safe-area-inset-bottom, 0px));
}

.profile__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 52px;
}

.profile__logo {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  object-fit: contain;
}

.profile__phone {
  font-size: 18px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--color-text);
}

.profile__quick {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  overflow: hidden;
  border: 1px solid var(--color-divider);
  border-radius: 12px;
  background: var(--color-card-bg);
  box-shadow: var(--titanium-shadow);
}

.profile__quick-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  min-width: 0;
  padding: 16px 6px;
  color: var(--color-text);
}

.profile__quick-item + .profile__quick-item {
  border-left: 1px solid var(--color-divider);
}

.profile__quick-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  color: var(--color-primary);

  svg {
    width: 24px;
    height: 24px;
  }
}

.profile__quick-label {
  display: -webkit-box;
  overflow: hidden;
  width: 100%;
  font-size: 10.5px;
  line-height: 1.3;
  text-align: center;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.profile__utility {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  overflow: hidden;
  border: 1px solid var(--color-divider);
  border-radius: 12px;
  background: var(--color-card-bg);
  box-shadow: var(--titanium-shadow);
}

.profile__utility-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 7px;
  padding: 15px 8px;
  color: var(--color-primary);

  svg {
    width: 24px;
    height: 24px;
  }

  span {
    font-size: 12px;
    font-weight: 500;
    color: var(--color-text);
  }
}

.profile__utility-item + .profile__utility-item {
  border-left: 1px solid var(--color-divider);
}

.profile__group {
  margin-top: 4px;
}

.profile__group-title {
  margin: 8px 0 6px;
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--color-text-muted);
}

.profile__rows {
  overflow: hidden;
  border: 1px solid var(--color-divider);
  border-radius: 12px;
  background: var(--color-card-bg);
  box-shadow: var(--titanium-shadow);
}

.profile__row {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 12px 14px;
  text-align: left;
}

.profile__row + .profile__row {
  border-top: 1px solid var(--color-divider);
}

.profile__row-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;

  img {
    width: 26px;
    height: 26px;
    object-fit: contain;
  }
}

.profile__row-label {
  flex: 1;
  font-size: 14px;
  color: var(--color-text);
}

.profile__row-chevron {
  width: 18px;
  height: 18px;
  color: var(--color-text-muted);
}

.profile__logout {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 46px;
  margin-top: 4px;
  border: 1px solid var(--color-primary);
  border-radius: 10px;
  background: var(--color-card-bg);
  color: var(--color-primary);
  font-size: 15px;
  font-weight: 600;

  svg {
    width: 19px;
    height: 19px;
  }
}
</style>
