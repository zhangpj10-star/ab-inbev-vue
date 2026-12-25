import { DEFAULT_SKIN, getSkinApiEnvKey, resolveSkin } from './skins.js'

/**
 * 开发/测试环境里所有皮肤共用的代理目标环境变量名，按优先级排列。
 *
 * 这些键的语义都是「一个地址给所有皮肤共用」，命中任意一个就直接作为
 * dev server 的代理目标，不必再按皮肤拆 VITE_API_URL_{国家}_{皮肤}。
 */
export const UNIVERSAL_DEV_API_URL_KEYS = [
  'VITE_DEV_API_URL',
  'VITE_API_URL_DEV',
  'VITE_TEST_API_URL',
  'VITE_API_URL_TEST',
  'VITE_LOCAL_API_URL',
  'DEV_API_URL',
  'TEST_API_URL',
  'LOCAL_API_URL',
]

/**
 * 判断一个环境变量键名是否表示「开发/测试/本地通用」的 API 地址。
 *
 * 除了上面显式列出的键名外，任何键名同时包含 DEV/TEST/LOCAL 与 API 的键也
 * 视为通用地址；但按「国家 + 皮肤」生成的 VITE_API_URL_{...} 不算，避免
 * 误把某个皮肤专属的开发地址当成全局代理目标。
 *
 * @param {string} key 待判断的环境变量键名
 * @returns {boolean} 是否为通用开发/测试 API 地址键名
 */
export function isUniversalDevApiEnvKey(key) {
  if (typeof key !== 'string' || key === '') return false
  // 排除按国家 + 皮肤生成的专属键，如 VITE_API_URL_BANGLADESH_ABINBEV
  if (/^VITE_API_URL_.+_.+$/.test(key)) return false
  const upper = key.toUpperCase()
  const hasApi = upper.includes('API')
  const isDevLike = upper.includes('DEV') || upper.includes('TEST') || upper.includes('LOCAL')
  return hasApi && isDevLike
}

/**
 * 从环境变量中查找所有皮肤共用的开发/测试 API 地址。
 *
 * 查找顺序：显式通用键（按上方优先级）→ 其他通用键（按名字排序）。
 * 未命中时返回空字符串，由调用方回落到按皮肤的键。
 *
 * @param {object} [env] 环境变量对象，默认取当前模块的 import.meta.env
 * @returns {string} 通用开发/测试 API 地址，未配置时为空串
 */
export function resolveUniversalDevApiUrl(env = import.meta.env ?? {}) {
  const safeEnv = env && typeof env === 'object' ? env : {}

  for (const key of UNIVERSAL_DEV_API_URL_KEYS) {
    const value = safeEnv[key]
    if (value) return value
  }

  const genericKeys = Object.keys(safeEnv)
    .filter((key) => !UNIVERSAL_DEV_API_URL_KEYS.includes(key) && isUniversalDevApiEnvKey(key))
    .sort()

  for (const key of genericKeys) {
    const value = safeEnv[key]
    if (value) return value
  }

  return ''
}

/** 从环境变量中解析指定皮肤对应的 API 地址 */
export function resolveApiUrl(skin = resolveSkin(), env = import.meta.env ?? {}) {
  const safeEnv = env && typeof env === 'object' ? env : {}
  const apiEnvKey = getSkinApiEnvKey(skin)
  return safeEnv[apiEnvKey] || safeEnv.VITE_API_URL || ''
}

/** 开发环境代理目标地址 */
export function resolveDevProxyTarget(env = {}, skin) {
  const safeEnv = env && typeof env === 'object' ? env : {}
  const resolvedSkin = skin || safeEnv.VITE_SKIN || DEFAULT_SKIN

  // 所有皮肤共用的开发/测试地址优先，保证切换皮肤时不换代理目标
  const universal = resolveUniversalDevApiUrl(safeEnv)
  if (universal) return universal

  const apiEnvKey = getSkinApiEnvKey(resolvedSkin)
  return safeEnv[apiEnvKey] || safeEnv.VITE_API_URL || ''
}
