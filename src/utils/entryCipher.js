/**
 * `/e/<payload>` 加密推广入口的编解码。
 *
 * payload = base64url(
 *   IV(16B) || AES-128-CBC-PKCS7(明文目标 URI) || HMAC-SHA256(IV || ciphertext)
 * )
 *
 * - IV 每次加密随机生成并前置在密文里：目标 URI 本身带 2 位 t，不能再用 t
 *   派生 IV；随机 IV 同样保证同一目标每次刷新得到不同 payload。
 * - 末尾 32 字节 HMAC 提供完整性校验：AES-CBC 本身没有 MAC，只改 IV/密文也可能
 *   解出另一个合法站内目标，因此解密前必须先验 MAC，不匹配直接拒绝。
 * - base64url 只替换 `+` / `/`，保留结尾 `=` padding。
 *
 * 这是前端混淆/随机化 + 防篡改，不是安全边界；key 与 API 报文加密共用
 * （cryptoKey.js），MAC key 由同一 key 固定派生。
 *
 * 这个模块不 import netaes.js / Md5.ts：Node 20 下测试可以直接加载。
 */
import CryptoJS from 'crypto-js'

import { getCryptoKeyString } from './cryptoKey.js'

/** payload 只允许 base64url 字符，结尾最多两个 `=`。 */
const PAYLOAD_PATTERN = /^[A-Za-z0-9_-]+={0,2}$/

/** AES-CBC 的 IV 固定 16 字节。 */
const IV_BYTES = 16

/** PKCS7 下最短密文是一个分组。 */
const MIN_CIPHERTEXT_BYTES = 16

/** HMAC-SHA256 输出 32 字节。 */
const MAC_BYTES = 32

/** 解码后的最小字节数：IV + 一个密文分组 + MAC。 */
const MIN_DECODED_BYTES = IV_BYTES + MIN_CIPHERTEXT_BYTES + MAC_BYTES

/** payload 字符串长度下限（64 字节 base64 后为 88 字符）。 */
const MIN_PAYLOAD_LENGTH = 88

/** payload 长度上限：防超长输入。 */
const MAX_PAYLOAD_LENGTH = 4096

/**
 * 加密与 MAC 共用的 key 字符串。
 *
 * @returns {string} 16 字符 AES key
 */
function aesKey() {
  return getCryptoKeyString()
}

/**
 * 由共享 key 固定派生 HMAC key。
 *
 * @returns {import('crypto-js').lib.WordArray} MAC key
 */
function macKey() {
  return CryptoJS.enc.Utf8.parse(`${getCryptoKeyString()}:entry:mac`)
}

/**
 * 常量时间比较两个十六进制字符串，避免按字节提前返回。
 *
 * @param {string} left 实际 MAC（hex）
 * @param {string} right 期望 MAC（hex）
 * @returns {boolean} 是否一致
 */
function constantTimeEqual(left, right) {
  if (left.length !== right.length) return false
  let diff = 0
  for (let i = 0; i < left.length; i++) {
    diff |= left.charCodeAt(i) ^ right.charCodeAt(i)
  }
  return diff === 0
}

/**
 * 加密完整站内目标 URI。
 *
 * @param {string} uri 站内绝对 URI（例如 `/c/2DARM4/reg?t=A7`）
 * @returns {string} base64url payload；入参非法或加密失败返回空串
 */
export function encryptEntryUri(uri) {
  if (typeof uri !== 'string' || !uri) return ''
  try {
    const key = CryptoJS.enc.Utf8.parse(aesKey())
    const iv = CryptoJS.lib.WordArray.random(IV_BYTES)
    const encrypted = CryptoJS.AES.encrypt(CryptoJS.enc.Utf8.parse(uri), key, {
      iv,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    })
    // signed = IV || ciphertext，MAC 覆盖两者；concat 会 mutate 调用方，先 clone。
    const signed = iv.clone().concat(encrypted.ciphertext)
    const mac = CryptoJS.HmacSHA256(signed, macKey())
    const packed = signed.concat(mac)
    // 保留结尾 `=`：URL 路径里是合法字符，也方便与规划文档的示例对齐。
    return CryptoJS.enc.Base64.stringify(packed).replace(/\+/g, '-').replace(/\//g, '_')
  } catch {
    return ''
  }
}

/**
 * 解密 `/e/<payload>` 的 payload。
 *
 * 先验 HMAC，再 AES 解密；篡改 IV/密文/MAC 或截断都返回空串。
 *
 * @param {string} payload base64url payload
 * @returns {string} 目标 URI；格式非法、被篡改或解密失败返回空串
 */
export function decryptEntryUri(payload) {
  const value = String(payload ?? '')
  if (value.length < MIN_PAYLOAD_LENGTH || value.length > MAX_PAYLOAD_LENGTH) return ''
  if (!PAYLOAD_PATTERN.test(value)) return ''
  try {
    const base64 = value.replace(/-/g, '+').replace(/_/g, '/')
    const decoded = CryptoJS.enc.Base64.parse(base64)
    if (decoded.sigBytes < MIN_DECODED_BYTES) return ''

    const words = decoded.words.slice(0)
    const signedBytes = decoded.sigBytes - MAC_BYTES
    const iv = CryptoJS.lib.WordArray.create(words.slice(0, IV_BYTES / 4), IV_BYTES)
    const ciphertext = CryptoJS.lib.WordArray.create(
      words.slice(IV_BYTES / 4),
      signedBytes - IV_BYTES,
    )
    const mac = CryptoJS.lib.WordArray.create(words.slice(signedBytes / 4), MAC_BYTES)
    const signed = CryptoJS.lib.WordArray.create(words.slice(0), signedBytes)

    const expected = CryptoJS.HmacSHA256(signed, macKey())
    if (!constantTimeEqual(mac.toString(), expected.toString())) return ''

    const key = CryptoJS.enc.Utf8.parse(aesKey())
    const decrypted = CryptoJS.AES.decrypt(CryptoJS.lib.CipherParams.create({ ciphertext }), key, {
      iv,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    })
    return decrypted.toString(CryptoJS.enc.Utf8)
  } catch {
    return ''
  }
}
