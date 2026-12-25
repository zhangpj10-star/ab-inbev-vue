import assert from 'node:assert/strict'
import test from 'node:test'

import { decryptEntryUri, encryptEntryUri } from './entryCipher.js'

// `/e/<payload>` 的编解码：随机 IV 前置于密文，末尾 32 字节 HMAC-SHA256。
// 加密只是前端混淆/随机化 + 防篡改，不是安全边界。

const TARGET = '/c/2DARM4/reg?t=1762300000000'

/**
 * payload(base64url, 保留 =) → 原始字节。
 *
 * @param {string} payload base64url payload
 * @returns {Buffer} 解码后的字节
 */
const toBytes = (payload) => Buffer.from(payload.replace(/-/g, '+').replace(/_/g, '/'), 'base64')

/**
 * 原始字节 → payload（标准 base64 转 base64url，保留 = padding）。
 *
 * @param {Buffer} bytes 字节
 * @returns {string} payload
 */
const toPayload = (bytes) => bytes.toString('base64').replace(/\+/g, '-').replace(/\//g, '_')

test('round-trip：目标 URI 原样解回', () => {
  const payload = encryptEntryUri(TARGET)
  assert.ok(payload)
  assert.equal(decryptEntryUri(payload), TARGET)
})

test('含中文与特殊 query 的目标也原样解回', () => {
  const target = '/myteam/detail?level=1&note=%E4%B8%AD%E6%96%87&x=a%2Fb'
  const payload = encryptEntryUri(target)
  assert.equal(decryptEntryUri(payload), target)
})

test('随机 IV：同一目标两次密文不同，但都能解回', () => {
  const a = encryptEntryUri(TARGET)
  const b = encryptEntryUri(TARGET)
  assert.notEqual(a, b)
  assert.equal(decryptEntryUri(a), TARGET)
  assert.equal(decryptEntryUri(b), TARGET)
})

test('payload 只含 URL-safe 字符，可保留结尾 =', () => {
  const payload = encryptEntryUri('/product')
  assert.match(payload, /^[A-Za-z0-9_-]+={0,2}$/)
  assert.ok(!payload.includes('+'))
  assert.ok(!payload.includes('/'))
  assert.equal(decryptEntryUri(payload), '/product')
})

test('篡改 IV 第一字节 → 空串', () => {
  const bytes = toBytes(encryptEntryUri(TARGET))
  bytes[0] ^= 0xff
  assert.equal(decryptEntryUri(toPayload(bytes)), '')
})

test('篡改 ciphertext 中间字节 → 空串', () => {
  const bytes = toBytes(encryptEntryUri(TARGET))
  bytes[16 + 8] ^= 0xff
  assert.equal(decryptEntryUri(toPayload(bytes)), '')
})

test('篡改 MAC 最后字节 → 空串', () => {
  const bytes = toBytes(encryptEntryUri(TARGET))
  bytes[bytes.length - 1] ^= 0xff
  assert.equal(decryptEntryUri(toPayload(bytes)), '')
})

test('截断 IV/ciphertext/MAC → 空串', () => {
  const bytes = toBytes(encryptEntryUri(TARGET))

  assert.equal(decryptEntryUri(toPayload(bytes.subarray(0, bytes.length - 1))), '')
  assert.equal(decryptEntryUri(toPayload(bytes.subarray(0, bytes.length - 32))), '')
  assert.equal(decryptEntryUri(toPayload(bytes.subarray(0, 16))), '')
})

test('空值/非字符串/非法字符返回空串', () => {
  assert.equal(encryptEntryUri(''), '')
  assert.equal(encryptEntryUri(null), '')
  assert.equal(encryptEntryUri(undefined), '')
  assert.equal(decryptEntryUri(''), '')
  assert.equal(decryptEntryUri('short'), '')
  assert.equal(decryptEntryUri('!'.repeat(88)), '')
  assert.equal(decryptEntryUri(`${'A'.repeat(44)}+${'B'.repeat(44)}`), '')
})
