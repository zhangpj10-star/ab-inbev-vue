/**
 * 提现页的常量与纯派生（规划书 §4.5）。
 *
 * 快捷金额是参考站的数值 `[100, 500, 1000, 5000]`，按所选提现类型的
 * `[minAmount, maxAmount]` **毛额区间**过滤；过滤后为空则整块隐藏
 * （不发明别的数值——后端配的范围说了算）。
 */

/** 参考站的四档快捷提现金额（毛额意向） */
export const WITHDRAW_QUICK_AMOUNTS = [100, 500, 1000, 5000]

/**
 * 按毛额区间过滤快捷金额。
 *
 * @param {number} min 所选类型的 minAmount（0 = 不限）
 * @param {number} max 所选类型的 maxAmount（0 = 不限）
 * @returns {number[]} 落在区间内的快捷金额，可能为空数组
 */
export function filterWithdrawQuickAmounts(min, max) {
  const low = Number(min) || 0
  const high = Number(max) || 0
  return WITHDRAW_QUICK_AMOUNTS.filter(
    (amount) => (low <= 0 || amount >= low) && (high <= 0 || amount <= high),
  )
}
