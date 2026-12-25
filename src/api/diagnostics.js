import { get } from '@/utils/axios'

/**
 * 后端此刻实际认定的来源 IP，以及这个 IP 已经占掉的限流额度。
 *
 * 不鉴权、也不弹错误 toast：要查的恰恰是被 429 挡在登录之外的人，
 * 再叠一层「请先登录」只会把现场盖掉。
 */
export const getClientIp = () => get('/app/getClientIp', undefined, { hideErrorToast: true })
