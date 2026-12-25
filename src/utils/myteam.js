/**
 * 团队映射的纯函数。
 *
 * 放在这里而不是 api/myteam.js：那个模块 import 了 axios（在 import 环里），
 * `node --test` 直接 import 不进来。api/myteam.js 原样再导出，页面的
 * import 路径保持不变。
 */

export const mapPlayerInfo = (data = {}) => ({
  amount: String(data.amount ?? '0'),
  moblie: data.phoneNumber ?? data.moblie ?? '',
  moblie_qu: data.areaCode ?? data.moblie_qu ?? '',
  invitation: data.inviteCode ?? data.invitation ?? '',
  userid: data.playerId ?? data.userid ?? '',
})

export const mapTeamInfo = (data = {}) => {
  const levels = Array.isArray(data.promoteList) ? data.promoteList : []
  const level = (layer) => levels.find((item) => Number(item.layer) === layer) || {}
  return {
    all_team_count: String(data.allLevel ?? 0),
    all_team_income: String(data.totalCommission ?? data.totalEarnings ?? 0),
    task1_count: String(level(1).level ?? 0),
    task2_count: String(level(2).level ?? 0),
    task3_count: String(level(3).level ?? 0),
    lv1_team_income: String(level(1).earnings ?? 0),
    lv2_team_income: String(level(2).earnings ?? 0),
    lv3_team_income: String(level(3).earnings ?? 0),
    lv1_rate: String(level(1).commissionRate ?? data.nextRate ?? 0),
    lv2_rate: String(level(2).commissionRate ?? data.secondRate ?? 0),
    lv3_rate: String(level(3).commissionRate ?? data.thirdRate ?? 0),
  }
}

export const mapTeamMember = (item = {}) => ({
  id: `${item.phoneNumber ?? ''}-${item.createTime ?? ''}`,
  phoneNumber: item.phoneNumber ?? '',
  // 金额保留后端给的原串（decimal 渲染，如 "100.00"）：走 Number 会把
  // "12.50" 折成 "12.5"，页面上与其它金额的两位小数不一致。
  rechargeAmount: String(item.rechargeAmount ?? '0'),
  createTime: item.createTime ?? '',
})

export const mapTeamDetailStats = (data = {}) => ({
  nextLevel: Number(data.nextLevel ?? 0),
  nextAmount: String(data.nextAmount ?? '0'),
  secondLevel: Number(data.secondLevel ?? 0),
  secondAmount: String(data.secondAmount ?? '0'),
  thirdLevel: Number(data.thirdLevel ?? 0),
  thirdAmount: String(data.thirdAmount ?? '0'),
})

/**
 * 团队明细里的手机号打码（规划书 §4.4.9，纯展示层）。
 *
 * 保留前 3 位与后 3 位，中间按被遮住的位数打星：`9171234567` → `917****567`。
 * 打码只发生在展示上——接口原样返回完整手机号，页面不得把它写进别的地方。
 *
 * @param {string} value 完整手机号
 * @returns {string} 打码后的号码；空值返回空串
 */
export const maskPhoneNumber = (value = '') => {
  const phone = String(value ?? '')
  if (!phone) return ''
  if (phone.length <= 6) return '*'.repeat(phone.length)
  return `${phone.slice(0, 3)}${'*'.repeat(phone.length - 6)}${phone.slice(-3)}`
}

/**
 * 佣金费率的展示文本（规划书 §4.4.9）：`35.00` → `35%`；为 0 / 缺失 → `—`。
 *
 * 后端费率是 StringFixed(2)（"35.00"），直接拼 `%` 会显示成 "35.00%"，
 * 与参考截图（35% / 2% / 1%）不一致；0 表示该层没配，显示 `—` 而不是 `0%`。
 *
 * @param {string|number} value 费率
 * @returns {string} 展示用费率
 */
export const formatRatePercent = (value) => {
  const rate = Number(value)
  if (!Number.isFinite(rate) || rate === 0) return '—'
  return `${rate}%`
}
