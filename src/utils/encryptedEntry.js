/**
 * `/e/<payload>` 推广入口的目标校验与链接构建。
 *
 * 加密只做混淆/随机化，不是安全边界；但入口会把解密结果直接交给 router，
 * 所以目标必须严格限制为站内绝对路径，禁止外部 URL、协议相对地址和 `/e/`
 * 递归，避免开放重定向与循环跳转。
 */
import { acceptInviteCode } from '../theme/siteConfigRules.js'
import { encodeCompactPromo, encodeCompactTarget, isPromoTag } from './compactEntry.js'

/**
 * 解密后明文的形态校验规则。
 *
 * 推广链接只接受 4–12 位字母数字（站点真实规则可能更窄，注册页会再按站点
 * 配置校验）。
 */
export const URL_INVITE_RULE = { length: 12, charset: 'alnum', case: 'mixed' }

/** 目标 URI 的最大长度（正常站内路径远小于这个值）。 */
const MAX_TARGET_LENGTH = 2048

/** 形如 `http:` / `javascript:` 的 scheme。 */
const SCHEME_PATTERN = /^[A-Za-z][A-Za-z0-9+.-]*:/

/** 控制字符（含换行、制表符）。 */
const CONTROL_PATTERN = /[\u0000-\u001F\u007F]/

/** `/e/...`、`/e?...`、`/e#...` 递归入口（大小写不敏感）。 */
const ENTRY_PATH_PATTERN = /^\/e(?:[/?#]|$)/i

/** 百分号编码残留（多层编码检查）。 */
const PERCENT_PATTERN = /%[0-9A-Fa-f]{2}/

/** `.` / `..` 路径段。 */
const DOT_SEGMENT_PATTERN = /(^|\/)\.\.?(\/|$)/

/** 受控解码的最大轮数。 */
const MAX_DECODE_PASSES = 3

/**
 * 受控百分号解码，最多 3 轮。
 *
 * @param {string} uri 原始目标
 * @returns {string} 解码后的值；非法百分号编码返回空串
 */
function decodeForValidation(uri) {
  let value = uri
  for (let pass = 0; pass < MAX_DECODE_PASSES; pass++) {
    let next
    try {
      next = decodeURIComponent(value)
    } catch {
      return ''
    }
    if (next === value) break
    value = next
  }
  return value
}

/**
 * 判断解密结果是否是可安全跳转的站内目标。
 *
 * 先做最多 3 轮受控解码，再在解码后的值上校验，防止 `/%2f%2fevil.com`、
 * `/%5cevil.com`、`/%2e%2e/evil`、`/e%2fabc`、`/%65/abc`、`/%00` 这类编码绕过。
 * 校验通过后调用方仍跳转**原始**目标，不改变用户目标。
 *
 * @param {string} uri 解密出的目标 URI
 * @returns {boolean} 是否允许跳转
 */
export function isInternalTarget(uri) {
  if (typeof uri !== 'string') return false
  if (!uri || uri.length > MAX_TARGET_LENGTH) return false

  const decoded = decodeForValidation(uri)
  if (!decoded || decoded.length > MAX_TARGET_LENGTH) return false
  // 3 轮后仍有百分号编码：多层编码，直接拒绝。
  if (PERCENT_PATTERN.test(decoded)) return false

  // 必须是站内绝对路径；scheme 与协议相对地址都拒绝。
  if (!decoded.startsWith('/')) return false
  if (SCHEME_PATTERN.test(decoded)) return false
  if (decoded.startsWith('//')) return false
  if (decoded.includes('\\')) return false
  if (CONTROL_PATTERN.test(decoded)) return false
  // 不允许解密结果再次是 /e/ 入口，防递归。
  if (ENTRY_PATH_PATTERN.test(decoded)) return false
  // 不允许 . / .. 路径段（可能被浏览器规范化到别的路径）。
  if (DOT_SEGMENT_PATTERN.test(decoded)) return false
  return true
}

/**
 * 把站内目标 URI 加密成 `/e/<token>`。
 *
 * 优先用紧凑 token；目标不适配紧凑格式时由 compactEntry 回落到完整 URI。
 *
 * @param {string} targetUri 站内绝对 URI
 * @returns {string} `/e/<token>`；目标非法或加密失败返回空串
 */
export function buildEntryPath(targetUri) {
  if (!isInternalTarget(targetUri)) return ''
  const token = encodeCompactTarget(targetUri)
  return token ? `/e/${token}` : ''
}

/**
 * 构建会员自己的推广入口链接（站内路径，不含 origin）。
 *
 * 目标固定为 `/c/{邀请码}/reg?t={t}`，使用最短的推广专用（kind 0x20）紧凑 token。
 *
 * @param {string} code 邀请码明文
 * @param {string} t 2 位随机字母/数字
 * @returns {string} `/e/<token>`；入参非法返回空串
 */
export function buildPromoEntryPath(code, t) {
  const tag = String(t ?? '')
  const cleaned = acceptInviteCode(code, URL_INVITE_RULE)
  if (!cleaned || !isPromoTag(tag)) return ''
  const token = encodeCompactPromo(cleaned, tag)
  return token ? `/e/${token}` : ''
}

export { isPromoTag, nextTag } from './compactEntry.js'
