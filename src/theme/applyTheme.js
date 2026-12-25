const toKebab = (str) => str.replace(/([A-Z])/g, '-$1').toLowerCase()

const hexToRgba = (hex, alpha = 1) => {
  const normalized = String(hex || '').replace('#', '')
  if (!normalized) return `rgba(0, 0, 0, ${alpha})`
  const full =
    normalized.length === 3
      ? normalized
          .split('')
          .map((char) => char + char)
          .join('')
      : normalized
  const int = Number.parseInt(full, 16)
  if (Number.isNaN(int)) return `rgba(0, 0, 0, ${alpha})`
  const r = (int >> 16) & 255
  const g = (int >> 8) & 255
  const b = int & 255
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

/**
 * 状态语义色的默认值（与规划书 §3.1 一致）。
 *
 * 成功/失败/处理中表达的是业务状态而非品牌，各皮肤通常一致，
 * 因此在这里给一份默认值，避免在 themes.js 的每个主题里重复八遍。
 * 某个皮肤若需要不同取值，在 themes.js 的 colors 里定义同名 key 即可覆盖
 * （abinbev 沿用 statusSuccess）。
 */
const STATUS_COLOR_DEFAULTS = {
  statusSuccess: '#2d6a4f',
  statusFailed: '#ee0a24',
  statusPending: '#ff7a00',
}

/**
 * 将主题 token 写入 document 根节点 CSS 变量。
 *
 * @param {object} theme 主题配置，含 colors 与 gradient 两组 token
 * @returns {void}
 */
export function applyTheme(theme) {
  if (!theme) return

  const root = document.documentElement
  const { colors: themeColors = {}, gradient = {} } = theme
  // 主题定义优先于默认值，所以默认值在前展开。
  const colors = { ...STATUS_COLOR_DEFAULTS, ...themeColors }

  Object.entries(colors).forEach(([key, value]) => {
    root.style.setProperty(`--color-${toKebab(key)}`, value)
  })

  Object.entries(gradient).forEach(([key, value]) => {
    root.style.setProperty(`--gradient-${toKebab(key)}`, value)
  })

  const pageBase = colors.pageBg || colors.appBg || '#ffffff'
  const pageGradient = gradient.pageBg
  root.style.setProperty(
    '--page-surface-bg',
    pageGradient ? `${pageGradient}, ${pageBase}` : pageBase,
  )

  if (colors.primary) {
    root.style.setProperty('--color-primary-soft', hexToRgba(colors.primary, 0.08))
    root.style.setProperty('--color-primary-soft-active', hexToRgba(colors.primary, 0.14))
    root.style.setProperty('--van-primary-color', colors.primary)
    root.style.setProperty('--van-button-primary-background', colors.primary)
    root.style.setProperty('--van-button-primary-border-color', colors.primary)
  }
}
