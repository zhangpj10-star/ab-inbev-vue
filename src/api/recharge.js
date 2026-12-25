import { get, post } from '@/utils/axios'

// 纯映射放 @/utils/recharge（零依赖，node --test 可跑）。
export {
  mapRechargeChannel,
  mapRechargeConfig,
  mapRechargeOrder,
  mapRechargeApply,
  rechargeOrderStatusKind,
} from '@/utils/recharge'

export const isApiSuccess = (res) => Number(res?.code) === 200
export const getApiData = (res, fallback = null) => (isApiSuccess(res) ? res.data : fallback)

export const getRechargeConfig = () => get('/app/getRechargeConfig')

export const rechargeOrder = (data) => post('/app/rechargeOrder', data)

/**
 * 分页参数同时带 pageNum 和 lastId。
 *
 * 服务端只认 pageNum/pageSize（internal/app/handlers.go 的 pageForm，全仓没有
 * 任何 lastId），缺了 pageNum 会被 pagination.Normalize 归一成 1——每次「加载更多」
 * 都拿回第一页，列表要么永远只有一页，要么把同一页重复追加。
 *
 * lastId 一并保留：H5 这边已经按游标改过，等服务端支持游标分页时不必再动调用方。
 */
export const queryRechargeOrderList = (params = { pageNum: 1, lastId: 0, pageSize: 10 }) =>
  post('/app/queryRechargeOrderList', params)

// --- recharge appeals (补单/申诉) ------------------------------------------
//
// When a deposit is paid but the channel callback never lands, the order is
// left pending. The player files an appeal against it with a payment proof
// screenshot, and an operator reviews it in the console.

/**
 * 查询可申诉的充值订单（补单列表）。
 *
 * 只返回未成功入账的订单——已入账的订单没有申诉的必要。
 *
 * @param {{pageNum: number, pageSize: number}} params 分页参数
 * @returns {Promise<object>} 接口响应，data.list 为订单数组
 */
export const queryRechargeSupplementOrderList = (params = { pageNum: 1, pageSize: 10 }) =>
  post('/app/queryRechargeSupplementOrderList', params)

/**
 * 提交充值申诉。
 *
 * @param {number} orderId 被申诉的充值订单 ID，取自补单列表的 orderId
 * @param {string} applyProof 支付凭证路径，由 uploadImage 返回
 * @returns {Promise<object>} 接口响应，成功时 data 为 true
 */
export const rechargeOrderApply = (orderId, applyProof) =>
  post('/app/rechargeOrderApply', { orderId, applyProof })

/**
 * 查询本人的申诉记录。
 *
 * @param {{pageNum: number, pageSize: number}} params 分页参数
 * @returns {Promise<object>} 接口响应，data.list 为申诉数组
 */
export const queryRechargeApplyOrderList = (params = { pageNum: 1, pageSize: 10 }) =>
  post('/app/queryRechargeApplyOrderList', params)

/**
 * 上传支付凭证图片。
 *
 * FormData 会跳过请求加密拦截器（axios.js 中对 FormData 做了短路），
 * 因此这里直接以 multipart 提交；服务端同样跳过解密。
 *
 * @param {File} file 待上传的图片文件
 * @param {string} [picturePath='recharge'] 服务端存储子目录
 * @returns {Promise<object>} 接口响应，data.imageUrl 为回传给 applyProof 的相对路径
 */
export const uploadImage = (file, picturePath = 'recharge') => {
  const form = new FormData()
  form.append('file', file)
  form.append('picturePath', picturePath)
  return post('/app/uploadImage', form)
}
