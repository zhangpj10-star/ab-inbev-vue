/**
 * 充值配置 / 订单映射的纯函数。
 *
 * 放在这里而不是 api/recharge.js：那个模块 import 了 axios（在 import 环里），
 * `node --test` 直接 import 不进来。api/recharge.js 原样再导出，页面的
 * import 路径保持不变。
 */

/**
 * 解析通道的固定面额。
 *
 * 服务端这一列是 varchar，原样透传不解析（pay_channel_config.fixed_amount）。
 * 按非数字切分，"100,500,1000" 和 "[100,500,1000]" 都能吃下；空值得到空数组。
 */
export const parseFixedAmount = (value) => {
  if (Array.isArray(value)) return value.map(Number).filter((n) => Number.isFinite(n) && n > 0)
  return String(value ?? '')
    .split(/[^\d.]+/)
    .map(Number)
    .filter((n) => Number.isFinite(n) && n > 0)
}

export const mapRechargeChannel = (channel = {}) => ({
  channelId: channel.channelId,
  channelCode: channel.channelCode ?? '',
  channelName: channel.channelName ?? '',
  typeId: channel.typeId,
  typeCode: channel.typeCode ?? '',
  rechargeMinAmount: Number(channel.rechargeMinAmount ?? 0),
  rechargeMaxAmount: Number(channel.rechargeMaxAmount ?? 0),
  // 服务端这个字段叫 sort，不叫 rechargeSort。读错的后果是所有通道排序都是 0，
  // 顺序退化成后端返回的顺序——看起来"能用"，所以一直没被发现。
  rechargeSort: Number(channel.rechargeSort ?? channel.sort ?? 0),
  fixedAmount: parseFixedAmount(channel.fixedAmount),
})

/**
 * 把服务端的充值配置整理成「支付方式 → 通道」两级。
 *
 * 服务端返回的是**扁平数组**，每行是一个「通道 × 支付方式」的组合
 * （pay_channel_config CROSS JOIN pay_type_config，见 ListRechargeChannels）。
 * 这里按 typeId 归拢回两级。
 *
 * 之前这里按 `type.payChannelDetails` 取通道——那是另一版服务端的形状，现在的
 * 接口没有这个字段。于是每一行都被当成一个"支付方式"，通道一个都解析不出来：
 * 页面上是 N 个一模一样的方式名（N = 启用通道数），下面没有任何可选通道，
 * 最小/最大金额回落成 0。
 */
export const mapRechargeConfig = (list = []) => {
  const byType = new Map()
  const channels = []

  for (const row of list) {
    const mapped = mapRechargeChannel(row)
    channels.push(mapped)

    const key = String(row.typeId ?? row.typeCode ?? '')
    if (!byType.has(key)) {
      byType.set(key, {
        typeId: row.typeId,
        typeName: row.typeName ?? '',
        typeCode: row.typeCode ?? '',
        channels: [],
      })
    }
    byType.get(key).channels.push(mapped)
  }

  const types = [...byType.values()]
  for (const t of types) t.channels.sort((a, b) => a.rechargeSort - b.rechargeSort)
  channels.sort((a, b) => a.rechargeSort - b.rechargeSort)
  return { types, channels }
}

export const mapRechargeOrder = (item = {}) => ({
  orderId: item.orderId,
  orderNo: item.orderNo ?? '',
  typeName: item.typeName ?? '',
  orderStatus: Number(item.orderStatus ?? 0),
  // 金额保留后端给的原串（decimal 渲染，如 "500.00"）：与团队明细的
  // rechargeAmount（utils/myteam.js）同一取向，走 Number 会把 "500.00"
  // 折成 "500"，同一屏里两种小数位不一致。
  rechargeAmount: String(item.rechargeAmount ?? '0'),
  channelName: item.channelName ?? '',
  orderDate: item.orderDate ?? '',
})

/**
 * 充值单状态的语义分组（规划书 §5.3）：`1` 已支付（成功）、`2` 失败、
 * 其余（含 0 待支付）=待处理。
 *
 * **充值单与提现单不是同一套枚举**（提现是 3 完成 / 2 失败 / 其余处理中，
 * 见 utils/withdraw.js 的 withdrawOrderStatusKind）：禁止把一张表的判断
 * 抄到另一张表上（§9-C10）。
 *
 * @param {number|string} status 后端 orderStatus
 * @returns {'success'|'failed'|'pending'} 语义分组
 */
export const rechargeOrderStatusKind = (status) => {
  const n = Number(status)
  if (n === 1) return 'success'
  if (n === 2) return 'failed'
  return 'pending'
}

/**
 * 将申诉记录映射为页面模型。
 *
 * @param {object} item 接口返回的单条申诉
 * @returns {object} 页面使用的申诉对象，checkStatus 0 审核中 / 1 通过 / 2 拒绝
 */
export const mapRechargeApply = (item = {}) => ({
  id: item.id,
  orderId: item.orderId,
  orderNo: item.orderNo ?? '',
  applyOrderNo: item.applyOrderNo ?? '',
  applyProof: item.applyProof ?? '',
  // 0 pending, 1 approved, 2 rejected
  checkStatus: Number(item.checkStatus ?? 0),
  // 与 mapRechargeOrder 一致：金额保留后端原串（"500.00" 不走 Number 折成 500）。
  rechargeAmount: String(item.rechargeAmount ?? '0'),
  remark: item.remark ?? '',
  createTime: item.createTime ?? '',
})
