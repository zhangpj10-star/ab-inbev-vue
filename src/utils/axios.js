import axios from 'axios'
import { createSign, encrypt, decrypt } from '@/utils/netaes.js'
import i18n from '@/i18n'
import { showToast } from 'vant'
import router from '@/router'
import { clearWithdrawWallet } from '@/api/wallet.js'
import { resolveApiUrl } from '@/theme/api'
// 时长放在无依赖的 constants 里：本模块在 import 环里，环里的模块在求值期读
// 本模块的导出会撞 TDZ（白屏）。见 constants/contentCache.js 的说明。
import { CONTENT_CACHE_SECONDS } from '@/constants/contentCache'

const getBaseURL = () => (import.meta.env.DEV ? '/api' : resolveApiUrl())

axios.defaults.baseURL = getBaseURL()
axios.defaults.timeout = 15000
axios.defaults.withCredentials = false

/**
 * 读接口的响应缓存。
 *
 * 只对显式传了 `cacheTime`（秒）的调用生效 —— 默认不缓存，省得哪天给一个会变的
 * 接口顺手带上。
 *
 * **存 localStorage，不是内存。** 省下来的请求主要来自会员反复打开 App：每次打开
 * 都是一次全新的页面加载，内存缓存在那一刻就没了。
 *
 * 键里带上参数：`queryRuleDescription` 按 classify 分，`queryBannerInfo` 按
 * bannerType 分，不同参数是不同内容。站点之间不用管 —— 每个站是独立域名，
 * localStorage 天然隔离。
 */
const CACHE_PREFIX = 'fw:apicache:'

export { CONTENT_CACHE_SECONDS }

const cacheKey = (url, paramsStr) => `${CACHE_PREFIX}${url}:${paramsStr}`

/** 缓存命中返回当初那个响应；没有、过期、坏了都返回 null。 */
const readCacheEntry = (url, paramsStr, ttlSec) => {
  try {
    const raw = localStorage.getItem(cacheKey(url, paramsStr))
    if (!raw) return null
    const entry = JSON.parse(raw)
    const age = Date.now() - Number(entry?.at)
    // 负数是「时间戳在未来」（会员把系统时间往前调过），和过期一样处理：
    // 当成命中的话，那台手机上这个接口再也不会刷新。
    if (!Number.isFinite(age) || age < 0 || age >= ttlSec * 1000) return null
    return entry.response ?? null
  } catch {
    return null
  }
}

const writeCacheEntry = (url, paramsStr, response) => {
  try {
    localStorage.setItem(cacheKey(url, paramsStr), JSON.stringify({ at: Date.now(), response }))
  } catch {
    /* 无痕模式、配额满：当作没有缓存，照常请求 */
  }
}

/** 本模块写下的所有缓存键。先收集再删，边遍历边删会跳过条目。 */
const cacheKeys = (prefix = CACHE_PREFIX) => {
  try {
    return Object.keys(localStorage).filter((k) => k.startsWith(prefix))
  } catch {
    return []
  }
}

export const clearCache = () => {
  for (const k of cacheKeys()) {
    try {
      localStorage.removeItem(k)
    } catch {
      /* 同上 */
    }
  }
}

export const clearCacheByUrl = (url) => {
  for (const k of cacheKeys(`${CACHE_PREFIX}${url}:`)) {
    try {
      localStorage.removeItem(k)
    } catch {
      /* 同上 */
    }
  }
}

// 加密与签名（POST）
axios.interceptors.request.use(
  (config) => {
    if (!import.meta.env.DEV) {
      config.baseURL = resolveApiUrl()
    }

    const method = config.method.toUpperCase()

    const token = localStorage.getItem('token')
    config.headers = {
      ...config.headers,
      Authorization: token,
    }

    if (method === 'POST') {
      // 上传凭证走 multipart：请求体不加密（后端同样跳过解密）。
      if (config.data instanceof FormData) {
        return config
      }
      const paramsStr = JSON.stringify(config.data ?? {})
      const dateTime = Date.now()
      const sign = createSign(dateTime, paramsStr)
      const encparamsStr = encrypt(paramsStr)

      config.data = {
        data: encparamsStr,
        sign,
        dateTime: String(dateTime),
      }
    }

    return config
  },
  (error) => Promise.reject(error),
)

const handleUnauthorized = (payload, hideErrorToast = false) => {
  if (payload && typeof payload === 'object') {
    payload.msg = null
  }
  if (!hideErrorToast) {
    const msg = i18n.global.t('errorMsg.error401') || 'Please log in to proceed'
    showToast(msg)
  }
  localStorage.removeItem('token')
  clearWithdrawWallet()
  // 这几个内容接口今天是站点级的（后端在 public 组，只按 siteID 取），缓存跨账号
  // 留着也不会串数据。清掉是留余地：哪天产品列表按 VIP 过滤了，不至于先漏一分钟。
  clearCache()
  const lastMode = localStorage.getItem('lastLoginMode') || 'phone'
  router.replace({ path: '/login', query: { mode: lastMode } })
}

axios.interceptors.response.use(
  (response) => {
    const resData = response.data
    // 如果是文件流响应，直接返回数据
    if (response?.request?.responseType === 'blob' || resData instanceof Blob) {
      return resData
    }

    const url = response.config?.url || ''
    const hideErrorToast = !!response.config?.hideErrorToast

    // 图形验证码不加密（保留与 java01-vue 同口径的分支）
    if (['/code'].includes(url)) {
      const plainCode = resData.code
      if (plainCode === 200) {
        return resData
      }
    }

    if (
      resData &&
      typeof resData === 'object' &&
      'code' in resData &&
      typeof resData.data === 'string'
    ) {
      const jsonStr = decrypt(resData.data)
      const payload = JSON.parse(jsonStr)

      const code = payload?.code
      if (code && code !== 200) {
        if (code === 401) {
          handleUnauthorized(payload, hideErrorToast)
        } else {
          const msg = payload?.msg || i18n.global.t(`errorMsg.error${code}`) || `error code ${code}`
          if (!hideErrorToast) showToast(msg)
        }
      } else {
        const innerCode = payload?.data?.code
        if (innerCode && innerCode !== 200) {
          if (innerCode === 401) {
            handleUnauthorized(payload, hideErrorToast)
          } else {
            const msg =
              payload?.data?.msg ||
              i18n.global.t(`errorMsg.error${innerCode}`) ||
              `error code ${innerCode}`
            if (!hideErrorToast) showToast(msg)
          }
        }
      }
      return payload
    } else {
      const code = resData?.code
      if (code === 401) {
        handleUnauthorized(resData, hideErrorToast)
      } else if (code != null) {
        // 没有业务码的响应（HTML 错误页 / 网关页）不弹提示：`errorMsg.errorundefined`
        // 这种 toast 只会让人以为 App 坏了，而且它本来就不是业务错误。
        const msg = i18n.global.t(`errorMsg.error${code}`) || `error code ${code}`
        code != 200 && !hideErrorToast && showToast(msg)
      }
    }

    return resData
  },
  (error) => Promise.reject(error),
)

/**
 * 只缓存成功的回包。
 *
 * 把一次后端抖动缓存一分钟，等于把那次故障也延长一分钟 —— 而表现是「刷新也没用」。
 * 非 200 的响应照常返回给调用方（拦截器已经弹过提示），只是不落缓存。
 */
const isCacheable = (response) => Number(response?.code) === 200

/** 带缓存地发请求。`cacheTime` 为 0（默认）时就是直通。 */
const withCache = (url, paramsStr, cacheTime, send) => {
  const ttl = Number(cacheTime || 0)
  if (ttl <= 0) return send()

  const hit = readCacheEntry(url, paramsStr, ttl)
  if (hit) return Promise.resolve(hit)

  return send().then((resp) => {
    if (isCacheable(resp)) writeCacheEntry(url, paramsStr, resp)
    return resp
  })
}

export const post = (url, data, config = {}) =>
  withCache(url, JSON.stringify(data ?? {}), config.cacheTime, () => axios.post(url, data, config))

export const get = (url, params, config = {}) =>
  withCache(url, JSON.stringify(params ?? {}), config.cacheTime, () =>
    axios.get(url, { params, ...config }),
  )
export const put = (url, data, config) => axios.put(url, data, config)
export const patch = (url, data, config) => axios.patch(url, data, config)
export const del = (url, config) => axios.delete(url, config)

export default axios
