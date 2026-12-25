/**
 * 金额输入框的过滤（充值/提现共用）。
 *
 * 与 java01-vue 的 van-field `type="digit"` 同口径：只留数字与小数点、
 * 最多两位小数、去掉多余的小数点。空串保留（清空输入要能还原占位符）。
 *
 * 这是**输入过滤**，不是校验：min/max、余额、费率都是提交前另算的。
 */
export const sanitizeAmountInput = (value) => {
  const raw = String(value ?? '')
  // 去掉除数字和小数点之外的字符（粘贴进来的逗号、货币号、空格都在这清掉）。
  const cleaned = raw.replace(/[^\d.]/g, '')
  const firstDot = cleaned.indexOf('.')
  if (firstDot === -1) return cleaned
  // 只保留第一个小数点，并把小数截到两位。
  const intPart = cleaned.slice(0, firstDot)
  const decPart = cleaned
    .slice(firstDot + 1)
    .replace(/\./g, '')
    .slice(0, 2)
  return `${intPart}.${decPart}`
}
