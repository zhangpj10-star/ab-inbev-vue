/**
 * `/e/<token>` 紧凑加密 token。
 *
 * token = base64url(
 *   AES-128-CBC-PKCS7(payload, key, fixedIV) || HMAC-SHA256(ciphertext, macKey)[0..8]
 * )
 *
 * - 固定 IV（16 字符）换取更短 token；t 是 2 位随机字母/数字，刷新时 t 变 →
 *   密文变。
 * - HMAC 只取前 8 字节（64 位截断），仍能挡住随手的篡改；AES-CBC 本身没有 MAC。
 * - payload 是二进制，第一字节 kind：
 *   - 0x20：推广注册 `kind | codeLen | packedCode | t(2B)`
 *   - 0x21：`/c/{code}` 页面 `kind | codeLen | packedCode | t(2B) | suffixLen | suffix`
 *   - 0x12：任意站内 URI `kind | uri(UTF-8)`
 *   - 0x10 / 0x11：旧版 6 字节毫秒时间戳格式，只保留解码，兼容已分享的 `/e/` 链接。
 * - code 用 6 bit/字符打包（0-9→0-9、A-Z→10-35、a-z→36-61）。
 *
 * 这里只负责编解码；目标是否可跳转仍由 `encryptedEntry.isInternalTarget` 校验。
 * 加密是前端混淆/随机化，不是安全边界。
 */
import CryptoJS from 'crypto-js'

import { getCryptoKeyString } from './cryptoKey.js'

/** 固定 IV：16 个 ASCII 字符。 */
const FIXED_IV = CryptoJS.enc.Utf8.parse('FWENTRYURLIV0001')

/** HMAC key：由共享 key 固定派生。 */
const MAC_KEY_STRING = `${getCryptoKeyString()}:compact:mac`

/** token 字符集：base64url，允许结尾 `=` padding。 */
const TOKEN_PATTERN = /^[A-Za-z0-9_-]+={0,2}$/

/** 6-bit 字符表：索引就是打包值。 */
const CODE_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz'

/** t 的字符集：大小写英文 + 数字。 */
const TAG_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'

/** t 的形态：恰好 2 位字母或数字。 */
const TAG_PATTERN = /^[A-Za-z0-9]{2}$/

/**
 * 是否是合法的 2 位 t（大小写字母/数字）。
 *
 * @param {string} t 待校验的值
 * @returns {boolean} 是否合法
 */
export function isPromoTag(t) {
  return typeof t === 'string' && TAG_PATTERN.test(t)
}

/**
 * 是否能被紧凑格式编码：4–12 位字母数字（与 URL 邀请码形态一致）。
 *
 * @param {string} code 邀请码
 * @returns {boolean} 是否可编码
 */
function isEncodableCode(code) {
  return typeof code === 'string' && code.length >= 4 && code.length <= 12
}

/** payload kind。 */
const KIND_PROMO = 0x20
const KIND_PAGE = 0x21
const KIND_URI = 0x12
/** 旧版 kind：6 字节时间戳格式，只保留解码，兼容已分享的 `/e/` 链接。 */
const KIND_PROMO_LEGACY = 0x10
const KIND_PAGE_LEGACY = 0x11

/** 新 t 占 2 字节、MAC 8 字节、suffix 上限 255 字节（1 字节长度字段）。 */
const TAG_BYTES = 2
/** 旧 token 的时间戳字段宽度（仅解码用）。 */
const LEGACY_TIMESTAMP_BYTES = 6
const MAC_BYTES = 8
const MAX_SUFFIX_BYTES = 255

/** token 长度上限。 */
const MAX_TOKEN_LENGTH = 4096

/** token 最短长度（24 字节 payload 的 base64url 是 32）。 */
const MIN_TOKEN_LENGTH = 20

/**
 * 生成新的 2 位随机 t（大小写英文/数字）。
 *
 * t 只有 62² 种组合，但只用来让同一个推广码每次刷新得到不同链接，不承担
 * 唯一性或安全职责。传 previous 时保证这一次与上一次不同，避免点了刷新却
 * 拿到同一条链接。
 *
 * @param {string} [previous=''] 上一次的 t
 * @returns {string} 2 位随机 t
 */
export function nextTag(previous = '') {
  const prev = String(previous ?? '')
  let tag = ''
  do {
    tag =
      TAG_CHARS[Math.floor(Math.random() * TAG_CHARS.length)] +
      TAG_CHARS[Math.floor(Math.random() * TAG_CHARS.length)]
  } while (tag === prev)
  return tag
}

/**
 * 字节数组 → WordArray。
 *
 * @param {Uint8Array} bytes 字节
 * @returns {import('crypto-js').lib.WordArray} WordArray
 */
function bytesToWordArray(bytes) {
  const words = []
  for (let i = 0; i < bytes.length; i++) {
    words[i >>> 2] = (words[i >>> 2] || 0) | (bytes[i] << (24 - (i % 4) * 8))
  }
  return CryptoJS.lib.WordArray.create(words, bytes.length)
}

/**
 * WordArray → 字节数组。
 *
 * @param {import('crypto-js').lib.WordArray} wordArray WordArray
 * @returns {Uint8Array} 字节
 */
function wordArrayToBytes(wordArray) {
  const { words, sigBytes } = wordArray
  const bytes = new Uint8Array(sigBytes)
  for (let i = 0; i < sigBytes; i++) {
    bytes[i] = (words[i >>> 2] >>> (24 - (i % 4) * 8)) & 0xff
  }
  return bytes
}

/**
 * 常量时间比较两个字节数组。
 *
 * @param {Uint8Array} left 实际 MAC
 * @param {Uint8Array} right 期望 MAC
 * @returns {boolean} 是否一致
 */
function constantTimeEqual(left, right) {
  if (left.length !== right.length) return false
  let diff = 0
  for (let i = 0; i < left.length; i++) diff |= left[i] ^ right[i]
  return diff === 0
}

/**
 * 字节数组 → base64url（保留结尾 `=`）。
 *
 * @param {Uint8Array} bytes 字节
 * @returns {string} base64url
 */
function bytesToToken(bytes) {
  return CryptoJS.enc.Base64.stringify(bytesToWordArray(bytes))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
}

/**
 * base64url → 字节数组；格式非法返回 null。
 *
 * @param {string} token base64url
 * @returns {Uint8Array|null} 字节
 */
function tokenToBytes(token) {
  try {
    const base64 = token.replace(/-/g, '+').replace(/_/g, '/')
    return wordArrayToBytes(CryptoJS.enc.Base64.parse(base64))
  } catch {
    return null
  }
}

/**
 * 加密二进制 payload。
 *
 * @param {Uint8Array} payload 明文 payload
 * @returns {string} token；失败返回空串
 */
function encryptPayload(payload) {
  try {
    const key = CryptoJS.enc.Utf8.parse(getCryptoKeyString())
    const latin1 = Array.from(payload, (byte) => String.fromCharCode(byte)).join('')
    const encrypted = CryptoJS.AES.encrypt(CryptoJS.enc.Latin1.parse(latin1), key, {
      iv: FIXED_IV,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    })
    const ciphertext = encrypted.ciphertext
    const mac = CryptoJS.HmacSHA256(ciphertext, MAC_KEY_STRING)
    const mac8 = CryptoJS.lib.WordArray.create(mac.words.slice(0, MAC_BYTES / 4), MAC_BYTES)
    const packed = ciphertext.clone().concat(mac8)
    return bytesToToken(wordArrayToBytes(packed))
  } catch {
    return ''
  }
}

/**
 * 解密 token 得到二进制 payload。
 *
 * @param {string} token base64url token
 * @returns {Uint8Array|null} payload；校验/解密失败返回 null
 */
function decryptPayload(token) {
  const value = String(token ?? '')
  if (value.length < MIN_TOKEN_LENGTH || value.length > MAX_TOKEN_LENGTH) return null
  if (!TOKEN_PATTERN.test(value)) return null

  const bytes = tokenToBytes(value)
  if (!bytes || bytes.length < 16 + MAC_BYTES) return null

  try {
    const ciphertextBytes = bytes.subarray(0, bytes.length - MAC_BYTES)
    const macBytes = bytes.subarray(bytes.length - MAC_BYTES)
    const ciphertext = bytesToWordArray(ciphertextBytes)

    const expectedMac = CryptoJS.HmacSHA256(ciphertext, MAC_KEY_STRING)
    const expectedBytes = wordArrayToBytes(expectedMac).subarray(0, MAC_BYTES)
    if (!constantTimeEqual(macBytes, expectedBytes)) return null

    const key = CryptoJS.enc.Utf8.parse(getCryptoKeyString())
    const decrypted = CryptoJS.AES.decrypt(CryptoJS.lib.CipherParams.create({ ciphertext }), key, {
      iv: FIXED_IV,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    })
    if (decrypted.sigBytes <= 0) return null
    const latin1 = CryptoJS.enc.Latin1.stringify(decrypted)
    return Uint8Array.from(latin1, (char) => char.charCodeAt(0))
  } catch {
    return null
  }
}

/**
 * 邀请码 → 6-bit 打包字节；含非法字符返回 null。
 *
 * @param {string} code 邀请码
 * @returns {Uint8Array|null} 打包字节
 */
function packCode(code) {
  const bytes = new Uint8Array(Math.ceil((code.length * 6) / 8))
  let bitPos = 0
  for (const char of code) {
    const value = CODE_CHARS.indexOf(char)
    if (value < 0) return null
    for (let shift = 5; shift >= 0; shift--) {
      if ((value >> shift) & 1) bytes[bitPos >> 3] |= 1 << (7 - (bitPos & 7))
      bitPos += 1
    }
  }
  return bytes
}

/**
 * 6-bit 打包字节 → 邀请码。
 *
 * @param {Uint8Array} bytes 打包字节
 * @param {number} codeLen 字符数
 * @returns {string} 邀请码；越界/非法返回空串
 */
function unpackCode(bytes, codeLen) {
  let code = ''
  let bitPos = 0
  for (let i = 0; i < codeLen; i++) {
    let value = 0
    for (let j = 0; j < 6; j++) {
      const byte = bytes[bitPos >> 3]
      if (byte === undefined) return ''
      value = (value << 1) | ((byte >> (7 - (bitPos & 7))) & 1)
      bitPos += 1
    }
    if (value >= CODE_CHARS.length) return ''
    code += CODE_CHARS[value]
  }
  return code
}

/**
 * 写入 2 字节 ASCII t。
 *
 * @param {Uint8Array} bytes 目标字节
 * @param {number} offset 起始偏移
 * @param {string} t 2 位字母/数字
 * @returns {boolean} t 是否合法并写入
 */
function writeTag(bytes, offset, t) {
  if (!isPromoTag(t)) return false
  for (let i = 0; i < TAG_BYTES; i++) bytes[offset + i] = t.charCodeAt(i)
  return true
}

/**
 * 读取 2 字节 ASCII t。
 *
 * @param {Uint8Array} bytes 字节
 * @param {number} offset 起始偏移
 * @returns {string} 2 位 t；越界/非法返回空串
 */
function readTag(bytes, offset) {
  if (offset + TAG_BYTES > bytes.length) return ''
  let tag = ''
  for (let i = 0; i < TAG_BYTES; i++) tag += String.fromCharCode(bytes[offset + i])
  return isPromoTag(tag) ? tag : ''
}

/**
 * 读取旧 token 的 6 字节大端毫秒时间戳。
 *
 * @param {Uint8Array} bytes 字节
 * @param {number} offset 起始偏移
 * @returns {string} 13 位时间戳；非法返回空串
 */
function readTimestamp(bytes, offset) {
  if (offset + LEGACY_TIMESTAMP_BYTES > bytes.length) return ''
  let value = 0
  for (let i = 0; i < LEGACY_TIMESTAMP_BYTES; i++) value = value * 256 + bytes[offset + i]
  const timestamp = String(value)
  return /^\d{13}$/.test(timestamp) ? timestamp : ''
}

/**
 * 按字段宽度读取 t：新 token 是 2 字节字母数字，旧 token 是 6 字节时间戳。
 *
 * @param {Uint8Array} bytes 字节
 * @param {number} offset 起始偏移
 * @param {number} size 字段宽度
 * @returns {string} t；非法返回空串
 */
function readTagValue(bytes, offset, size) {
  return size === LEGACY_TIMESTAMP_BYTES ? readTimestamp(bytes, offset) : readTag(bytes, offset)
}

/**
 * 判断 t 字段是否非零（用于区分“没有外层 t”和真实的 t）。
 *
 * @param {Uint8Array} bytes 字节
 * @param {number} offset 起始偏移
 * @param {number} size 字段宽度
 * @returns {boolean} 是否存在 t
 */
function hasTagValue(bytes, offset, size) {
  if (offset + size > bytes.length) return false
  for (let i = 0; i < size; i++) {
    if (bytes[offset + i] !== 0) return true
  }
  return false
}

/**
 * 从 `/c/{code}` 之后的 suffix 中摘掉 query 的 `t` 并保留 hash。
 *
 * @param {string} suffix `/product?t=...&x=1#h` 之类的尾巴
 * @returns {{ suffix: string, t: string }} 去掉 t 的 suffix 与原 t
 */
function stripSuffixTag(suffix) {
  const hashIndex = suffix.indexOf('#')
  const hash = hashIndex >= 0 ? suffix.slice(hashIndex) : ''
  const beforeHash = hashIndex >= 0 ? suffix.slice(0, hashIndex) : suffix
  const queryIndex = beforeHash.indexOf('?')
  if (queryIndex < 0) return { suffix: beforeHash + hash, t: '' }

  const pathPart = beforeHash.slice(0, queryIndex)
  const params = new URLSearchParams(beforeHash.slice(queryIndex + 1))
  const t = params.get('t') || ''
  params.delete('t')
  const query = params.toString()
  return { suffix: `${pathPart}${query ? `?${query}` : ''}${hash}`, t }
}

/**
 * 把 t 补回 suffix（放在 `#` 前，已有 query 用 `&`）。
 *
 * @param {string} suffix suffix
 * @param {string} t 2 位字母/数字
 * @returns {string} 补好 t 的 suffix
 */
function appendTag(suffix, t) {
  const hashIndex = suffix.indexOf('#')
  const hash = hashIndex >= 0 ? suffix.slice(hashIndex) : ''
  const base = hashIndex >= 0 ? suffix.slice(0, hashIndex) : suffix
  const separator = base.includes('?') ? '&' : '?'
  return `${base}${separator}t=${t}${hash}`
}

/**
 * 安全 decodeURIComponent。
 *
 * @param {string} value 原值
 * @returns {string|null} 解码值；非法返回 null
 */
function safeDecode(value) {
  try {
    return decodeURIComponent(value)
  } catch {
    return null
  }
}

/**
 * 字节数组 → UTF-8 字符串；坏字节返回空串。
 *
 * @param {Uint8Array} bytes 字节
 * @returns {string} 字符串
 */
function decodeUtf8(bytes) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    return ''
  }
}

/**
 * 构造推广注册 payload（kind 0x20）。
 *
 * @param {string} code 邀请码
 * @param {string} t 2 位随机字母/数字
 * @returns {Uint8Array|null} payload
 */
function buildPromoPayload(code, t) {
  const packed = packCode(code)
  if (!isEncodableCode(code) || !packed || !isPromoTag(t)) return null
  const bytes = new Uint8Array(2 + packed.length + TAG_BYTES)
  bytes[0] = KIND_PROMO
  bytes[1] = code.length
  bytes.set(packed, 2)
  writeTag(bytes, 2 + packed.length, t)
  return bytes
}

/**
 * 构造 `/c/{code}` 页面 payload（kind 0x21）。
 *
 * @param {string} code 邀请码
 * @param {string} t 2 位随机字母/数字；空串表示没有外层 t
 * @param {string} suffix 去掉 t 的 suffix
 * @returns {Uint8Array|null} payload
 */
function buildPagePayload(code, t, suffix) {
  const packed = packCode(code)
  const suffixBytes = new TextEncoder().encode(suffix)
  if (!isEncodableCode(code) || !packed) return null
  if (suffixBytes.length > MAX_SUFFIX_BYTES) return null

  const bytes = new Uint8Array(2 + packed.length + TAG_BYTES + 1 + suffixBytes.length)
  bytes[0] = KIND_PAGE
  bytes[1] = code.length
  bytes.set(packed, 2)
  // 没有 t 时两个字节保持 0，解码端据此区分“没有外层 t”和真实的 t。
  if (isPromoTag(t)) writeTag(bytes, 2 + packed.length, t)
  bytes[2 + packed.length + TAG_BYTES] = suffixBytes.length
  bytes.set(suffixBytes, 3 + packed.length + TAG_BYTES)
  return bytes
}

/**
 * 构造任意站内 URI payload（kind 0x12）。
 *
 * @param {string} uri 站内 URI
 * @returns {Uint8Array} payload
 */
function buildUriPayload(uri) {
  const uriBytes = new TextEncoder().encode(uri)
  const bytes = new Uint8Array(1 + uriBytes.length)
  bytes[0] = KIND_URI
  bytes.set(uriBytes, 1)
  return bytes
}

/**
 * 直接构造推广注册 token（最短）。
 *
 * @param {string} code 邀请码明文
 * @param {string} t 2 位随机字母/数字
 * @returns {string} token；入参非法返回空串
 */
export function encodeCompactPromo(code, t) {
  const tag = String(t ?? '')
  if (!isPromoTag(tag)) return ''
  const payload = buildPromoPayload(String(code ?? ''), tag)
  return payload ? encryptPayload(payload) : ''
}

/**
 * 按目标 URI 选择最紧凑的 kind 并生成 token。
 *
 * @param {string} targetUri 站内绝对 URI
 * @returns {string} token；入参非法返回空串
 */
export function encodeCompactTarget(targetUri) {
  if (typeof targetUri !== 'string' || !targetUri.startsWith('/')) return ''

  // kind 0x20：/c/{code}/reg?t=... 且没有其它 query。
  const promoMatch = /^\/c\/([^/?#]+)\/reg\?t=([A-Za-z0-9]{2})$/.exec(targetUri)
  if (promoMatch) {
    const code = safeDecode(promoMatch[1])
    const token = code == null ? '' : encodeCompactPromo(code, promoMatch[2])
    if (token) return token
  }

  // kind 0x21：其它 /c/{code}... 页面。
  const pageMatch = /^\/c\/([^/?#]+)(.*)$/.exec(targetUri)
  if (pageMatch) {
    const code = safeDecode(pageMatch[1])
    const { suffix, t } = stripSuffixTag(pageMatch[2])
    // 原目标没有外层 t 时不要凭空补一个，否则 login?redirect=... 这类目标
    // 刷新后会多出一个 t。需要 t 的调用方（守卫/推广）会自己带上。
    const tag = isPromoTag(t) ? t : ''
    // 旧版 13 位 t（或其它非 2 位形态）不当作新 tag，但放回 suffix，
    // 保证旧链接在地址栏遮罩后仍能原样还原。
    const finalSuffix = t && !tag ? appendTag(suffix, t) : suffix
    const payload = code == null ? null : buildPagePayload(code, tag, finalSuffix)
    const token = payload ? encryptPayload(payload) : ''
    if (token) return token
  }

  // kind 0x12：完整 URI 回落。
  return encryptPayload(buildUriPayload(targetUri))
}

/**
 * 解码推广注册 payload。
 *
 * @param {Uint8Array} payload 解密后的 payload
 * @param {number} tagBytes t 字段宽度（新格式 2，旧格式 6）
 * @returns {string} 目标 URI；非法返回空串
 */
function decodePromoPayload(payload, tagBytes) {
  if (payload.length < 2 + tagBytes) return ''
  const codeLen = payload[1]
  const packedLen = Math.ceil((codeLen * 6) / 8)
  if (payload.length !== 2 + packedLen + tagBytes) return ''
  const code = unpackCode(payload.subarray(2, 2 + packedLen), codeLen)
  const t = readTagValue(payload, 2 + packedLen, tagBytes)
  if (!isEncodableCode(code) || !t) return ''
  return `/c/${encodeURIComponent(code)}/reg?t=${t}`
}

/**
 * 解码 `/c/{code}` 页面 payload。
 *
 * @param {Uint8Array} payload 解密后的 payload
 * @param {number} tagBytes t 字段宽度（新格式 2，旧格式 6）
 * @returns {string} 目标 URI；非法返回空串
 */
function decodePagePayload(payload, tagBytes) {
  if (payload.length < 2 + tagBytes + 1) return ''
  const codeLen = payload[1]
  const packedLen = Math.ceil((codeLen * 6) / 8)
  const tagOffset = 2 + packedLen
  const suffixLengthOffset = tagOffset + tagBytes
  if (payload.length < suffixLengthOffset + 1) return ''
  const suffixLen = payload[suffixLengthOffset]
  if (payload.length !== suffixLengthOffset + 1 + suffixLen) return ''

  const code = unpackCode(payload.subarray(2, tagOffset), codeLen)
  if (!isEncodableCode(code)) return ''
  const hasT = hasTagValue(payload, tagOffset, tagBytes)
  const t = hasT ? readTagValue(payload, tagOffset, tagBytes) : ''
  if (hasT && !t) return ''
  const suffix = decodeUtf8(payload.subarray(suffixLengthOffset + 1))
  if (suffixLen > 0 && !suffix) return ''
  const finalSuffix = hasT ? appendTag(suffix, t) : suffix
  return `/c/${encodeURIComponent(code)}${finalSuffix}`
}

/**
 * 解码 compact token 为完整目标 URI。
 *
 * @param {string} token compact token
 * @returns {string} 目标 URI；格式/HMAC/解密失败返回空串
 */
export function decodeCompactTarget(token) {
  const payload = decryptPayload(token)
  if (!payload || payload.length < 1) return ''
  const kind = payload[0]

  if (kind === KIND_PROMO) return decodePromoPayload(payload, TAG_BYTES)
  if (kind === KIND_PAGE) return decodePagePayload(payload, TAG_BYTES)
  // 旧 token 已随推广链接分享出去，继续用旧宽度解码，不能一改了之。
  if (kind === KIND_PROMO_LEGACY) return decodePromoPayload(payload, LEGACY_TIMESTAMP_BYTES)
  if (kind === KIND_PAGE_LEGACY) return decodePagePayload(payload, LEGACY_TIMESTAMP_BYTES)

  if (kind === KIND_URI) {
    if (payload.length < 2) return ''
    return decodeUtf8(payload.subarray(1))
  }

  return ''
}
