import { post } from '@/utils/axios'

// 纯映射与地址解析放零依赖模块：api/*.js import 了 axios（在 import 环里），
// `node --test` 直接 import 不进来。这里再导出一次，页面的 import 路径
// （@/api/myProduct.js）保持不变。
export { mapMyProduct } from '@/utils/myProduct'
export { resolveProductImage } from '@/utils/imageUrl'

export const isApiSuccess = (res) => Number(res?.code) === 200
export const getApiData = (res, fallback = null) => (isApiSuccess(res) ? res.data : fallback)

export const queryMyProduct = (params = { pageSize: 10, pageNum: 1 }) =>
  post('/app/queryMyProduct', params)
