export const DEFAULT_SKIN = 'abinbev'
export const SKIN_STORAGE_KEY = 'app_skin'
export const DEFAULT_API_ENV_KEY = 'VITE_API_URL'

/** Convert a country/skin identifier into an environment-variable fragment, e.g. westAfrica -> WEST_AFRICA. */
export function toEnvSegment(value) {
  return String(value)
    .replace(/([a-z])([A-Z])/g, '$1_$2')
    .replace(/-/g, '_')
    .toUpperCase()
}

/** Build the API environment-variable name for a country + skin pair. */
export function buildApiEnvKey(skinId, tenantId) {
  return `VITE_API_URL_${toEnvSegment(tenantId)}_${toEnvSegment(skinId)}`
}

/**
 * A skin is the composition entry point: one palette, one layout and one tenant
 * configuration. The API environment variable is derived from "country + skin"
 * and falls back to VITE_API_URL when it is not configured.
 *
 * This project ships four skins:
 * - `abinbev`: Bangladesh / Bangla / BDT, AB InBev × Budweiser;
 * - `philipsbd`: Bangladesh / Bangla / BDT, Philips;
 * - `rolex`: Philippines / English / PHP, Rolex;
 * - `starbucksci`: Côte d'Ivoire / French / XOF, Starbucks.
 *
 * All share the skinSix layout and the same pages/components. Brand text is
 * read from the skin config (`brandName` / `brandMark`) instead of being
 * hard-coded in i18n, because several skins can use the same locale.
 */
export const skins = {
  /** Bangladesh · AB InBev (Budweiser) · Bangla (bn) · ab-inbev.my */
  abinbev: {
    themeId: 'abinbev',
    layoutId: 'skinSix',
    tenantId: 'bangladesh',
    locale: 'bn',
    appTitle: 'ab-inbev',
    brandName: 'AB InBev',
    brandMark: 'ab-inbev',
  },

  /** Bangladesh · Philips · Bangla (bn) · philips-bd.com */
  philipsbd: {
    // assetDir is required: themeId is `philips`, so without it assetUrl()
    // would look for src/assets/skin/philips and silently return empty strings.
    assetDir: 'philipsbd',
    themeId: 'philips',
    layoutId: 'skinSix',
    tenantId: 'bangladesh',
    locale: 'bn',
    appTitle: 'Philips',
    brandName: 'Philips',
    brandMark: 'PHILIPS',
  },

  /** Philippines · Rolex · English (en) · ph-rolex.com */
  rolex: {
    themeId: 'rolex',
    layoutId: 'skinSix',
    tenantId: 'philippines',
    locale: 'en',
    appTitle: 'rolex',
    brandName: 'Rolex',
    brandMark: 'ROLEX',
  },

  /** Côte d'Ivoire · Starbucks · French (fr) · starbucks-ci.com */
  starbucksci: {
    // assetDir is required: themeId is `starbucks`, so without it assetUrl()
    // would look for src/assets/skin/starbucks and silently return empty strings.
    assetDir: 'starbucksci',
    themeId: 'starbucks',
    layoutId: 'skinSix',
    tenantId: 'cotedivoire',
    locale: 'fr',
    appTitle: 'Starbucks',
    brandName: 'Starbucks',
    brandMark: 'STARBUCKS',
  },

  /** Rolex · senegal · fr */
  rolexsn: {
    themeId: 'rolexsn',
    layoutId: 'skinSix',
    tenantId: 'senegal',
    locale: 'fr',
    appTitle: 'rolex',
    brandName: 'Rolex',
    brandMark: 'ROLEX',
  },

  /** Dove · senegal · fr */
  dove: {
    themeId: 'dove',
    layoutId: 'skinSix',
    tenantId: 'senegal',
    locale: 'fr',
    appTitle: 'Dove',
    brandName: 'Dove',
    brandMark: 'Dove',
  },

  /** Dove · uganda.payaiu.com · en (same brand as `dove`, Uganda tenant) */
  uganda: {
    assetDir: 'uganda',
    themeId: 'dove',
    layoutId: 'skinSix',
    tenantId: 'uganda',
    locale: 'en',
    appTitle: 'Dove',
    brandName: 'Dove',
    brandMark: 'Dove',
  },

  /** Dove · dove.finance-rwd.com · en (same brand as `dove`, Rwanda tenant) */
  doverwd: {
    assetDir: 'doverwd',
    themeId: 'dove',
    layoutId: 'skinSix',
    tenantId: 'rwanda',
    locale: 'en',
    appTitle: 'Dove',
    brandName: 'Dove',
    brandMark: 'Dove',
  },

  /** Dove · dove.finance-vn.com · vi (same brand as `dove`, Vietnam tenant) */
  dovevn: {
    assetDir: 'dovevn',
    themeId: 'dove',
    layoutId: 'skinSix',
    tenantId: 'vietnam',
    locale: 'vi',
    appTitle: 'Dove',
    brandName: 'Dove',
    brandMark: 'Dove',
  },
}

export function getSkinApiEnvKey(skin = DEFAULT_SKIN) {
  const config = skins[skin] || skins[DEFAULT_SKIN]
  return buildApiEnvKey(skin in skins ? skin : DEFAULT_SKIN, config.tenantId)
}

function normalizeSkin(val) {
  if (val == null) return ''
  return String(val)
    .trim()
    .replace(/^['"]|['"]$/g, '')
}

/**
 * Resolve the skin: URL `?skin=` > build-time VITE_SKIN > localStorage > default.
 *
 * Skin ids reported by the site row that this build does not know (for example
 * an old `blueblack` / `nestle` value) are ignored, so the resolved skin never
 * becomes undefined. The literal `default` is the database column default and
 * also means "not configured".
 */
export function resolveSkin() {
  const fromUrl = normalizeSkin(new URLSearchParams(location.search).get('skin'))
  const fromStorage = normalizeSkin(localStorage.getItem(SKIN_STORAGE_KEY))
  const fromEnv = normalizeSkin(import.meta.env?.VITE_SKIN)

  const skin =
    (fromUrl && skins[fromUrl] && fromUrl) ||
    (fromEnv && skins[fromEnv] && fromEnv) ||
    (fromStorage && skins[fromStorage] && fromStorage) ||
    DEFAULT_SKIN
  return skins[skin] ? skin : DEFAULT_SKIN
}

/**
 * Read-only skin composition helpers.
 *
 * **This file is the single implementation**: `theme/skinContext.js` (used by
 * components and utilities without pulling layouts/pages) and `theme/index.js`
 * (the application entry) re-export from here. Keeping three copies previously
 * allowed the theme and the asset directory to resolve different skins.
 */

/** Read the skin composition config; every dimension expands from this object. */
export function getSkinConfig(skin = resolveSkin()) {
  return skins[skin] || skins[DEFAULT_SKIN]
}

/** Layout id bound to the current skin; the same layout can power several palettes. */
export function resolveLayoutId(skin = resolveSkin()) {
  return getSkinConfig(skin).layoutId
}

/** Locale bound to the current skin. */
export function resolveLocale(skin = resolveSkin()) {
  return getSkinConfig(skin).locale || getSkinConfig(DEFAULT_SKIN).locale || 'en'
}

/** Browser title bound to the current skin. */
export function resolveAppTitle(skin = resolveSkin()) {
  return getSkinConfig(skin).appTitle || getSkinConfig(DEFAULT_SKIN).appTitle || ''
}

/** Human-readable brand name for prose and share sheets (e.g. "AB InBev", "Rolex"). */
export function resolveBrandName(skin = resolveSkin()) {
  const config = getSkinConfig(skin)
  const fallback = getSkinConfig(DEFAULT_SKIN)
  return config.brandName || fallback.brandName || config.appTitle || fallback.appTitle || ''
}

/** Wordmark shown on the auth page and brand badges (e.g. "ab-inbev", "ROLEX"). */
export function resolveBrandMark(skin = resolveSkin()) {
  const config = getSkinConfig(skin)
  const fallback = getSkinConfig(DEFAULT_SKIN)
  return config.brandMark || config.brandName || fallback.brandMark || fallback.brandName || ''
}
