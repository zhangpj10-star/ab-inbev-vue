import { resolveSkin, getSkinConfig } from './skins'

/**
 * 只解析当前语言（供 i18n 使用）。
 *
 * 单独一个文件而不是走 theme/index：i18n 在 import 环里
 * （i18n ← utils/axios ← api ← 页面 ← router ← 主题），求值期从 theme/index
 * 取语言会把 layouts / 页面 / 主题应用逻辑整个拉进环里。这里只依赖 skins.js
 * —— 解析规则的实现也只有 skins.js 一份（见那里的说明）。
 */

/**
 * 当前皮肤配置的默认语言。
 *
 * @returns {string} 语言代码（如 en）；没有配置时回落 'en'
 */
export function resolveSkinLocale() {
  return getSkinConfig(resolveSkin()).locale || 'en'
}
