import { get, post } from '@/utils/axios'
import { CONTENT_CACHE_SECONDS } from '@/constants/contentCache'

// 纯取值逻辑放 @/utils/banner；mapProduct 放 @/utils/product（同理由）。
export { pickBannerImage } from '@/utils/banner'
export { mapProduct } from '@/utils/product'
// 产品图的地址解析在 @/utils/imageUrl 一处，其他 api 模块不再重复实现。
export { resolveProductImage } from '@/utils/imageUrl'

export const isApiSuccess = (res) => Number(res?.code) === 200
export const getApiData = (res, fallback = null) => (isApiSuccess(res) ? res.data : fallback)

// 这几个是站点级的静态内容：后端在 public 组、只按 siteID 取数，同一个站的所有
// 会员拿到的是同一份。缓存一分钟，运营改完下一分钟内生效。
// 详见 utils/axios.js 的 CONTENT_CACHE_SECONDS。
const contentCache = { cacheTime: CONTENT_CACHE_SECONDS }

export const getProductList = () => get('/app/getProductList', undefined, contentCache)
export const purchaseProduct = (productId) => post('/app/purchaseProduct', { productId })
export const queryBannerInfo = (bannerType = 1) =>
  post('/app/queryBannerInfo', { bannerType }, contentCache)
// 首页那个公告弹窗读的就是这一条（classify=1），和「平台规则」页同一份缓存。
export const queryRuleDescription = (classify = 1) =>
  post('/app/queryRuleDescription', { classify }, contentCache)
export const getCustomerServiceList = () =>
  get('/app/getCustomerServiceList', undefined, contentCache)

export const getHomePageCustomerService = () =>
  get('/app/getHomePageCustomerService', undefined, contentCache)
