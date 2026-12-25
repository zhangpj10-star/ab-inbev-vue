import { applyTheme } from './applyTheme'
import { layouts, getLayoutById } from './layouts'
import {
  skins,
  DEFAULT_SKIN,
  SKIN_STORAGE_KEY,
  resolveSkin,
  getSkinConfig,
  resolveLayoutId,
  resolveLocale,
  resolveAppTitle,
  resolveBrandName,
  resolveBrandMark,
} from './skins'
import { tenants } from './tenants'
import { themes } from './themes'
import { resolveApiUrl } from './api'
import { siteTenantOverrides } from './siteConfig'

export { resolveApiUrl } from './api'
export { resolveSiteLogo } from './siteConfig'
// 「皮肤怎么解析、语言/标题从哪来」的实现全在 skins.js（单点维护）；
// 这里与应用入口保持同一份，不再本地重复定义。
export { getSkinConfig, resolveLayoutId, resolveLocale, resolveAppTitle }
export { resolveBrandName, resolveBrandMark }

/** 当前 skin 对应的配色 token */
export function getThemeConfig(skin = resolveSkin()) {
  const { themeId } = getSkinConfig(skin)
  return themes[themeId] || themes[skins[DEFAULT_SKIN].themeId]
}

/**
 * 当前生效的租户配置（区号、时区、货币）。
 *
 * 皮肤自带的那份是**兜底**，站点行上配了的字段盖在上面。只覆盖站点真的配了的
 * 字段，判断在 siteTenantOverrides 里——列默认值当作没配（currencyCode USD、
 * currencySymbol $、dialCode +1、timezone UTC、logoImage ''）。
 */
export function getTenantConfig(skin = resolveSkin()) {
  const { tenantId } = getSkinConfig(skin)
  const base = tenants[tenantId] || tenants[skins[DEFAULT_SKIN].tenantId]
  return { ...base, ...siteTenantOverrides() }
}

/** 当前 skin 对应的布局组件配置 */
export function getLayoutConfig(skin = resolveSkin()) {
  return getLayoutById(resolveLayoutId(skin))
}

/** 启动时初始化主题，需在 createApp 之前调用 */
export function initTheme() {
  const fromUrl = String(new URLSearchParams(location.search).get('skin') || '')
    .trim()
    .replace(/^['"]|['"]$/g, '')
  const skin = resolveSkin()
  const theme = getThemeConfig(skin)
  const tenant = getTenantConfig(skin)
  const layoutId = resolveLayoutId(skin)
  const locale = resolveLocale(skin)
  const appTitle = resolveAppTitle(skin)

  applyTheme(theme)
  document.documentElement.setAttribute('data-skin', skin)
  document.documentElement.setAttribute('data-layout', layoutId)
  document.documentElement.setAttribute('lang', locale)
  if (appTitle) document.title = appTitle

  if (fromUrl && skins[fromUrl]) {
    localStorage.setItem(SKIN_STORAGE_KEY, skin)
  }

  return { skin, theme, tenant, layoutId, locale, appTitle, apiUrl: resolveApiUrl(skin) }
}

export { applyTheme, layouts, skins, tenants, themes, DEFAULT_SKIN, SKIN_STORAGE_KEY, resolveSkin }
