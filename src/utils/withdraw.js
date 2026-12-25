/**
 * 提现配置 / 订单映射与金额公式的纯函数。
 *
 * 放在这里而不是 api/withdraw.js：那个模块 import 了 axios（在 import 环里），
 * `node --test` 直接 import 不进来。api/withdraw.js 原样再导出，页面的
 * import 路径保持不变。
 */

export const mapWithdrawType = (item = {}) => ({
  typeId: item.typeId,
  typeCode: item.typeCode ?? '',
  typeName: item.typeName ?? '',
  minAmount: Number(item.minAmount ?? 0),
  maxAmount: Number(item.maxAmount ?? 0),
  serviceCharge: Number(item.serviceCharge ?? 0),
})

export const mapWithdrawConfig = (list = []) =>
  (Array.isArray(list) ? list : []).map(mapWithdrawType)

/**
 * 到账净额：毛额扣掉手续费后向下取整（三方渠道只收整数）。
 *
 * 服务端收到的 withdrawAmount 就是这个净额，手续费由它反推。
 */
export const calcWithdrawNet = (amount, serviceChargeRate) => {
  const value = Number(amount) || 0
  const rate = Number(serviceChargeRate) || 0
  if (rate <= 0 || rate >= 100) return Math.floor(value)
  return Math.floor((value * (100 - rate)) / 100)
}

/**
 * 由到账净额反推手续费，与服务端 withdrawFeeForNet 同一个公式：
 *
 *   service_charge 是**毛额**百分比，fee = gross*rate/100 且 gross = net + fee
 *   ⇒ fee = net * rate / (100 - rate)
 *
 * 以前这里按毛额算费（value*rate/100），再把 value-fee 向下取整当净额提交。
 * 取整之后服务端反推出来的费用和这里显示的对不上，会员看到的预览与实扣有差；
 * 贴着最低额提现时，取整还会把净额压到限额以下，被服务端 1021 拒掉。
 */
export const calcWithdrawFeeForNet = (net, serviceChargeRate) => {
  const value = Number(net) || 0
  const rate = Number(serviceChargeRate) || 0
  if (rate <= 0 || rate >= 100) return 0
  return Number(((value * rate) / (100 - rate)).toFixed(2))
}

/**
 * 毛额对应的手续费，用于展示。等价于 fee(net(gross))，因此与实扣一致。
 */
export const calcWithdrawFee = (amount, serviceChargeRate) =>
  calcWithdrawFeeForNet(calcWithdrawNet(amount, serviceChargeRate), serviceChargeRate)

/**
 * 构造银行卡提现的请求体。
 *
 * 银行卡号只作为「选了哪张卡」的凭据：服务端会到当前会员本人的有效绑卡里核对，
 * 并用库里的开户行/收款人/卡号写出款快照；这里带的 bankName/bankCode/
 * fullRecipientName 只为兼容旧服务端，不能当成收款人信息。
 *
 * @param {object} params
 * @param {object} params.type 提现类型配置
 * @param {object} params.wallet 选中的银行卡
 * @param {number} params.withdrawAmount 到账金额（整数，三方渠道限制）
 * @param {number} params.withdrawFee 前端展示用手续费；服务端会按费率重算并忽略此值
 * @param {string} [params.payPassword] 支付密码，仅在账号已配置时传入
 * @returns {object} 提现接口请求体
 */
export const buildBankWithdrawOrderPayload = ({
  type,
  wallet,
  withdrawAmount,
  withdrawFee,
  payPassword,
}) => {
  const payload = {
    typeId: type.typeId,
    typeCode: type.typeCode,
    bankName: wallet.bankName,
    bankCode: wallet.bankCode,
    fullRecipientName: wallet.fullRecipientName,
    bankAccountNumber: wallet.bankAccountNumber,
    withdrawAmount,
    // The server recomputes the fee from the configured rate and ignores this
    // value; it is sent only so the request shape stays unchanged.
    withdrawFee,
  }
  // Only accounts with a pay password configured send one.
  if (payPassword) payload.payPassword = payPassword
  return payload
}

export const mapWithdrawOrder = (item = {}) => ({
  // 服务端返回的是 orderNo/applyTime，没有 orderId/orderDate/typeName
  // （见 repository.WithdrawOrderRow）。以前直接读那三个字段：日期空白、
  // 列表 key 不稳、类型名走兜底文案。充值列表早就对齐过，提现漏了。
  orderId: item.orderId ?? item.orderNo,
  orderNo: item.orderNo ?? '',
  typeName: item.typeName ?? '',
  orderStatus: Number(item.orderStatus ?? 0),
  withdrawFee: Number(item.withdrawFee ?? 0),
  withdrawAmount: Number(item.withdrawAmount ?? 0),
  orderDate: item.orderDate ?? item.applyTime ?? '',
})

/**
 * 提现单状态的语义分组（规划书 §5.4）：`3` 已完成、`2` 失败、
 * 其余（含 1 已派单未到账）=处理中。
 *
 * **与充值单不是同一套枚举**（充值 1=成功 / 2=失败，见 utils/recharge.js 的
 * rechargeOrderStatusKind）：禁止互换（§9-C10）。
 *
 * @param {number|string} status 后端 orderStatus
 * @returns {'success'|'failed'|'pending'} 语义分组
 */
export const withdrawOrderStatusKind = (status) => {
  const n = Number(status)
  if (n === 3) return 'success'
  if (n === 2) return 'failed'
  return 'pending'
}

/**
 * 服务端口径下的「总扣款」（毛额）= 净额 + 由净额反推的手续费，用于
 * min/max 预检（`app/pay.go` 的 `total = withdrawAmount + withdrawFee`）。
 *
 * 为什么不能只按输入的毛额拦 min/max：提交的是**取整后的净额**，服务端拿
 * `net + fee` 去比 `[min, max]`；净额向下取整会让这个和比输入的毛额略小，
 * 毛额贴着 min 时可能被服务端 1021 拒（java01-vue 踩过的坑，§9-C7）。
 * 前端用它先算一遍，命中时给「略加大金额」的提示，而不是让会员收一句
 * 没有上下文的 Invalid amount。
 *
 * @param {number} gross 输入框里的毛额意向
 * @param {number} serviceChargeRate 毛额百分比费率
 * @returns {number} 服务端将用来判定的毛额
 */
export const calcWithdrawServerTotal = (gross, serviceChargeRate) => {
  const net = calcWithdrawNet(gross, serviceChargeRate)
  return net + calcWithdrawFeeForNet(net, serviceChargeRate)
}
