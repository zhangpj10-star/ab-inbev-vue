import { get, post } from '@/utils/axios'
import { CONTENT_CACHE_SECONDS } from '@/constants/contentCache'

// 纯映射（mapPlayerInfo / mapPlayerChange / mapSignBonusDetail /
// mapDailySalaryInfo / mapDailySalaryDetail）统一放 @/utils/mine：那边不 import
// 任何东西，能被 node --test 直接跑，而这个模块引了 axios（Vite 别名），测试里
// import 不进来。这里原样再导出，调用方的 import 路径保持不变。
export {
  mapPlayerInfo,
  mapPlayerChange,
  mapSignBonusDetail,
  mapDailySalaryInfo,
  mapDailySalaryDetail,
  sanitizeGiftCode,
} from '@/utils/mine'

export const isApiSuccess = (res) => Number(res?.code) === 200
export const getApiData = (res, fallback = null) => (isApiSuccess(res) ? res.data : fallback)

export const playerRegister = (data) => post('/playerRegister', data)
export const playerLogin = (data) => post('/playerLogin', data)
export const getPlayerInfo = () => get('/app/getPlayerInfo')
// 和 api/product.js 里那个是同一个接口，按 url + 参数共用同一份缓存 ——
// 首页公告和「平台规则」页都读 classify=1，各取一次是浪费。
export const queryRuleDescription = (classify = 1) =>
  post('/app/queryRuleDescription', { classify }, { cacheTime: CONTENT_CACHE_SECONDS })
export const receiveRedPacket = (redPacketCode) => post('/app/receiveRedPacket', { redPacketCode })

/**
 * 分页参数同时带 pageNum 和 lastId。
 *
 * 服务端只认 pageNum/pageSize（internal/app/handlers.go 的 pageForm，全仓没有
 * 任何 lastId），缺了 pageNum 会被 pagination.Normalize 归一成 1——每次「加载更多」
 * 都拿回第一页，列表要么永远只有一页，要么把同一页重复追加。
 *
 * lastId 一并保留：H5 这边已经按游标改过，等服务端支持游标分页时不必再动调用方。
 */
export const queryPlayerChangeList = (params = { pageNum: 1, lastId: 0, pageSize: 10 }) =>
  post('/app/queryPlayerChangeList', params)

export const getSignBonusDetail = () => get('/app/getSignBonusDetail')
export const receiveSignBonus = () => post('/app/receiveSignBonus')

/** 查询邀请等级配置列表 */
export const getInviteLevelList = () => get('/app/getInviteLevelList')
/** 查询每日薪资信息（当前等级/累计投资/日薪/今日领取状态） */
export const getDailySalaryInfo = () => get('/app/getDailySalaryInfo')
/** 领取当日薪资 */
export const claimDailySalary = () => post('/app/claimDailySalary')
/** 查询当日投资合计明细（按产品） */
export const getDailySalaryDetailList = () => get('/app/getDailySalaryDetailList')
