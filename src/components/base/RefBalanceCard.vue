<template>
  <section class="ref-balance">
    <div class="ref-balance__item">
      <span class="ref-balance__label">{{ label }}</span>
      <strong class="ref-balance__value">{{ formatMoney(balance) }}</strong>
      <i class="ref-balance__rule" aria-hidden="true"></i>
    </div>
    <div class="ref-balance__item">
      <span class="ref-balance__label">{{ promoLabel }}</span>
      <strong class="ref-balance__value">{{ formatMoney(promoIncome) }}</strong>
      <i class="ref-balance__rule" aria-hidden="true"></i>
    </div>
  </section>
</template>

<script setup>
import { useI18n } from 'vue-i18n'
import { formatMoney } from '@/utils/tenant'

/**
 * Reference-style balance card: primary-colour surface, two columns
 * (balance / promotion income), gold values with a short gold rule.
 */
defineProps({
  /** Member balance (raw string from playerInfo.amount) */
  balance: { type: String, default: '0' },
  /** Promotion income (team totalCommission) */
  promoIncome: { type: String, default: '0' },
})

const { t } = useI18n()
const label = t('home.balance.label')
const promoLabel = t('home.balance.promo')
</script>

<style scoped lang="scss">
.ref-balance {
  display: grid;
  grid-template-columns: 1fr 1fr;
  overflow: hidden;
  border-radius: 16px;
  background: var(--color-primary);
  box-shadow: var(--titanium-shadow);
  color: var(--color-primary-foreground);
}

.ref-balance__item {
  display: flex;
  flex-direction: column;
  padding: 18px;
}

.ref-balance__item + .ref-balance__item {
  border-left: 1px solid rgba(255, 255, 255, 0.16);
}

.ref-balance__label {
  font-size: 15px;
  line-height: 1.3;
  color: var(--color-primary-foreground);
}

.ref-balance__value {
  margin-top: 7px;
  font-size: 20px;
  font-weight: 700;
  line-height: 1.3;
  font-variant-numeric: tabular-nums;
  color: var(--brand-yellow);
}

.ref-balance__rule {
  width: 24px;
  height: 3px;
  margin-top: 8px;
  border-radius: 2px;
  background: var(--brand-yellow);
}
</style>
