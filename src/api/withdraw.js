import { get, post } from '@/utils/axios'

// 纯映射与金额公式放 @/utils/withdraw（零依赖，node --test 可跑）。
export {
  mapWithdrawType,
  mapWithdrawConfig,
  calcWithdrawNet,
  calcWithdrawFeeForNet,
  calcWithdrawFee,
  calcWithdrawServerTotal,
  buildBankWithdrawOrderPayload,
  mapWithdrawOrder,
  withdrawOrderStatusKind,
} from '@/utils/withdraw'

export const isApiSuccess = (res) => Number(res?.code) === 200
export const getApiData = (res, fallback = null) => (isApiSuccess(res) ? res.data : fallback)

export const getWithdrawConfig = () => get('/app/getWithdrawConfig')

export const withdrawOrder = (data) => post('/app/withdrawOrder', data)

/**
 * 分页参数同时带 pageNum 和 lastId。
 *
 * 服务端只认 pageNum/pageSize（internal/app/handlers.go 的 pageForm，全仓没有
 * 任何 lastId），缺了 pageNum 会被 pagination.Normalize 归一成 1——每次「加载更多」
 * 都拿回第一页，列表要么永远只有一页，要么把同一页重复追加。
 *
 * lastId 一并保留：H5 这边已经按游标改过，等服务端支持游标分页时不必再动调用方。
 */
export const queryWithdrawOrderList = (params = { pageNum: 1, lastId: 0, pageSize: 10 }) =>
  post('/app/queryWithdrawOrderList', params)
