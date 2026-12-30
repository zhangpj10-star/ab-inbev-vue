import { createI18n } from 'vue-i18n'
import en from './modules/en'
import bn from './modules/bn'
import fr from './modules/fr'
import vi from './modules/vi'
import { SUPPORTED_LOCALES } from './locales'
import { resolveSkinLocale } from '@/theme/locale'

/**
 * This build ships en + bn + fr + vi: abinbev/philipsbd use bn, rolex uses en,
 * starbucksci / dove / rolexsn use fr, dovevn uses vi, and en remains the
 * fallback / developer language. Brand names are injected from the skin config.
 * Adding a language: create modules/{locale}/index.js, wrap it with
 * withEnFallback, add it to messages and to SUPPORTED_LOCALES in locales.js —
 * component code does not change.
 */
export { SUPPORTED_LOCALES }

/**
 * 非 en 的模块与 en 合并回落（只兜底不替代翻译工作：启用第二语言时必须
 * 一次性补齐该语言全部 key，`src/i18n/localeParity.test.js` 会逐 key 校验）。
 *
 * @param {object} locale 目标语言模块
 * @returns {object} 合并 en 之后的语言模块
 */
export const withEnFallback = (locale) => ({
  ...en,
  ...locale,
})

const messages = {
  en,
  bn: withEnFallback(bn),
  fr: withEnFallback(fr),
  vi: withEnFallback(vi),
}

const skinLocale = resolveSkinLocale()
const initialLocale = SUPPORTED_LOCALES.includes(skinLocale) ? skinLocale : 'en'

const i18n = createI18n({
  legacy: false,
  locale: initialLocale,
  fallbackLocale: 'en',
  messages,
  globalInjection: true,
  flatJson: false,
  missingWarn: false,
  fallbackWarn: false,
})

export default i18n
