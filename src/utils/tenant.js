import { getTenantConfig as resolveTenantConfig } from '@/theme'

/** 当前皮肤租户配置（区号、语言、货币等） */
export function getTenantConfig() {
  return resolveTenantConfig()
}

/** 后端提交使用不带 + 的区号 */
export function normalizeDialCode(dialCode = getTenantConfig().dialCode) {
  return String(dialCode ?? '').replace(/^\+/, '')
}

/** 页面展示使用带 + 的区号 */
export function formatDialCode(dialCode = getTenantConfig().dialCode) {
  const code = normalizeDialCode(dialCode)
  return code ? `+${code}` : ''
}

/** 格式化金额展示 */
export function formatMoney(amount) {
  const val = amount ?? '0'
  const { currencySymbol, currencySpace } = getTenantConfig()
  return currencySpace ? `${currencySymbol} ${val}` : `${currencySymbol}${val}`
}
