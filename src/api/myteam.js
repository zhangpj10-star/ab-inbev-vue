import { get, post } from '@/utils/axios'

// 纯映射放 @/utils/myteam：那边不 import 任何东西，能被 node --test 直接跑；
// 本模块引了 axios，测试里 import 不进来。这里再导出一次，调用方不受影响。
export { mapPlayerInfo, mapTeamInfo, mapTeamMember, mapTeamDetailStats } from '@/utils/myteam'

export const isApiSuccess = (res) => Number(res?.code) === 200
export const getApiData = (res, fallback = null) => (isApiSuccess(res) ? res.data : fallback)

export const queryMyTeam = () => get('/app/queryMyTeam')

/**
 * 把团队页的推广长链换成站点短链服务生成的短链。
 *
 * 由服务端带着站点配置的令牌去请求短链服务，令牌不下发浏览器。站点没开短链、
 * 配置不全或短链服务不可用时后端会回 enabled=false，调用方继续用长链。
 * 隐藏错误提示：短链只是锦上添花，失败不该让会员看到一个报错弹窗。
 */
export const createPromoShortLink = (url) =>
  post('/app/createPromoShortLink', { url }, { hideErrorToast: true })

export const queryMyTeamDetail = (params = { layer: 1, pageNum: 1, pageSize: 10 }) =>
  post('/app/queryMyTeamDetail', params)
