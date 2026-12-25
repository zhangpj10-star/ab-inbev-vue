/**
 * 玩家 / 流水 / 福利相关映射的纯函数。
 *
 * 放在这里而不是 api/mine.js：那个模块 import 了 axios（在 import 环里），
 * `node --test` 直接 import 不进来；映射本身是零依赖的，抽出来后契约测试
 * （mapSignBonusDetail / mapDailySalaryInfo 的 fail-open 等）可以独立跑。
 * api/mine.js 原样再导出，页面的 import 路径保持不变。
 */

export const mapPlayerInfo = (data = {}) => ({
  amount: String(data.amount ?? '0'),
  moblie: data.phoneNumber ?? data.moblie ?? '',
  moblie_qu: data.areaCode ?? data.moblie_qu ?? '',
  invitation: data.inviteCode ?? data.invitation ?? '',
  playerId: String(data.playerId ?? data.userid ?? ''),
  userid: data.playerId ?? data.userid ?? '',
  // Whether the account has a pay password configured. Withdrawals only
  // require one when it is set, so the prompt is conditional.
  hasPayPassword: Boolean(data.hasPayPassword),
})

export const mapPlayerChange = (item = {}) => ({
  id: Number(item.id ?? 0),
  orderNo: item.orderNo ?? '',
  changeType: item.changeType ?? '',
  description: item.description ?? '',
  changeAmount: Number(item.changeAmount ?? 0),
  createTime: item.createTime ?? '',
})

export const mapSignBonusDetail = (data = {}) => ({
  // 站点配没配签到（后端 /app/getSignBonusDetail 的 enabled；字段缺失时按 true）。
  // 缺字段按 true：宁可多显示一个空页面，也不能因为一次请求失败把功能藏掉。
  enabled: data.enabled !== false,
  isSign: Boolean(data.isSign),
  // 金额保留后端给的原串（"12.50"）：走 Number 会折成 12.5，与其它金额的
  // 两位小数展示不一致（与 mapDailySalaryInfo 的取向一致）。
  bonusAmount: String(data.bonusAmount ?? '0'),
})

/** 每日薪资详情映射：等级/一级下级充值/日薪/领取状态等 */
export const mapDailySalaryInfo = (data = {}) => ({
  // 站点有没有配日薪（后端 /app/getDailySalaryInfo 的 enabled，迁移 00067 前后端
  // 没有这个字段）。缺字段按 true：宁可多显示一个空页面，也不能因为一次请求失败
  // 把功能藏掉。
  enabled: data.enabled !== false,
  level: Number(data.level ?? 0),
  totalInvestment: String(data.totalInvestment ?? '0'),
  subordinateInvestment: String(data.subordinateInvestment ?? data.subordinateRecharge ?? '0'),
  subordinateRecharge: String(data.subordinateRecharge ?? '0'),
  dailySalary: String(data.dailySalary ?? '0'),
  nextLevel: data.nextLevel ?? null,
  nextLevelInvestment: data.nextLevelInvestment ?? null,
  claimStatus: Number(data.claimStatus ?? 0),
  claimTime: data.claimTime ?? '',
  dailyInvestment: String(data.dailyInvestment ?? '0'),
  totalEarnings: String(data.totalEarnings ?? '0'),
  levelList: Array.isArray(data.levelList) ? data.levelList : [],
})

/** 每日薪资投资合计明细（按产品）映射 */
export const mapDailySalaryDetail = (item = {}) => ({
  productName: item.productName ?? '',
  investCount: Number(item.investCount ?? 0),
  investAmount: String(item.investAmount ?? '0'),
  earningsAmount: String(item.earningsAmount ?? '0'),
})

/**
 * 礼包码输入过滤（规划书 §4.4.18）：去掉全部空白字符并转大写。
 *
 * 礼包码是大写字母数字组合。会员从聊天记录里粘出来的码常带空格与换行，
 * 原样提交必被后端拒（错误信息说不清是哪个字符的问题）；样式上的
 * `text-transform: uppercase` 只影响显示，提交值必须在这里收敛。
 *
 * @param {string} value 输入框里的原始文本
 * @returns {string} 去空白、转大写后的码
 */
export const sanitizeGiftCode = (value = '') =>
  String(value ?? '')
    .replace(/\s+/g, '')
    .toUpperCase()
