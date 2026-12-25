import assert from 'node:assert/strict'
import test from 'node:test'

import { decodeCompactTarget, encodeCompactPromo, encodeCompactTarget } from './compactEntry.js'

const T = 'A7'
const T2 = 'b9'

/**
 * token(base64url, 保留 =) → 原始字节。
 *
 * @param {string} token compact token
 * @returns {Buffer} 字节
 */
const toBytes = (token) => Buffer.from(token.replace(/-/g, '+').replace(/_/g, '/'), 'base64')

/**
 * 原始字节 → token（保留 = padding）。
 *
 * @param {Buffer} bytes 字节
 * @returns {string} token
 */
const toToken = (bytes) => bytes.toString('base64').replace(/\+/g, '-').replace(/\//g, '_')

test('推广注册 token：6/4/9/12 位邀请码 round-trip', () => {
  for (const code of ['2DARM4', 'ABCD', 'SMOKEAG01', 'AbCdEf123456']) {
    const token = encodeCompactPromo(code, T)
    assert.ok(token, code)
    assert.equal(decodeCompactTarget(token), `/c/${code}/reg?t=${T}`)
  }
})

test('邀请码大小写/数字混合原样保留', () => {
  const code = 'aB3dE9'
  assert.equal(decodeCompactTarget(encodeCompactPromo(code, T)), `/c/${code}/reg?t=${T}`)
})

test('固定 IV：同 target 两次 token 相同；不同 t 不同', () => {
  const path = `/c/2DARM4/reg?t=${T}`
  assert.equal(encodeCompactTarget(path), encodeCompactTarget(path))
  assert.notEqual(encodeCompactTarget(path), encodeCompactTarget(`/c/2DARM4/reg?t=${T2}`))
})

test('篡改任意字节/HMAC 返回空串', () => {
  const token = encodeCompactPromo('2DARM4', T)
  const bytes = toBytes(token)

  const first = Buffer.from(bytes)
  first[0] ^= 0xff
  assert.equal(decodeCompactTarget(toToken(first)), '')

  const middle = Buffer.from(bytes)
  middle[8] ^= 0xff
  assert.equal(decodeCompactTarget(toToken(middle)), '')

  const mac = Buffer.from(bytes)
  mac[mac.length - 1] ^= 0xff
  assert.equal(decodeCompactTarget(toToken(mac)), '')
})

test('截断 token 返回空串', () => {
  const bytes = toBytes(encodeCompactPromo('2DARM4', T))
  assert.equal(decodeCompactTarget(toToken(bytes.subarray(0, bytes.length - 1))), '')
  assert.equal(decodeCompactTarget(toToken(bytes.subarray(0, bytes.length - 8))), '')
  assert.equal(decodeCompactTarget(toToken(bytes.subarray(0, 8))), '')
})

test('kind 0x20：/c/{code}/reg?t=...', () => {
  const token = encodeCompactTarget(`/c/2DARM4/reg?t=${T}`)
  assert.equal(decodeCompactTarget(token), `/c/2DARM4/reg?t=${T}`)
})

test('kind 0x21：/c/{code} 页面与二级页', () => {
  assert.equal(
    decodeCompactTarget(encodeCompactTarget(`/c/2DARM4/product?t=${T}`)),
    `/c/2DARM4/product?t=${T}`,
  )
  assert.equal(
    decodeCompactTarget(encodeCompactTarget(`/c/2DARM4/myteam/detail?level=1&t=${T}`)),
    `/c/2DARM4/myteam/detail?level=1&t=${T}`,
  )
})

test('kind 0x21：hash 放在 t 之后保留', () => {
  const target = `/c/2DARM4/product?x=1&t=${T}#foo`
  assert.equal(decodeCompactTarget(encodeCompactTarget(target)), target)
})

test('kind 0x21：原目标没有外层 t 时，不凭空补 t', () => {
  const target = '/c/2DARM4/login?redirect=%2Fc%2F2DARM4%2Fteam%3Ft%3D1762300000000'
  assert.equal(decodeCompactTarget(encodeCompactTarget(target)), target)
})

test('kind 0x12：任意站内 URI 回落', () => {
  assert.equal(
    decodeCompactTarget(encodeCompactTarget(`/reg?c=2DARM4&t=${T}`)),
    `/reg?c=2DARM4&t=${T}`,
  )
  assert.equal(decodeCompactTarget(encodeCompactTarget('/login')), '/login')
})

test('token 只含 URL-safe 字符，可保留结尾 =', () => {
  for (const target of [`/c/2DARM4/reg?t=${T}`, '/product', '/login']) {
    const token = encodeCompactTarget(target)
    assert.match(token, /^[A-Za-z0-9_-]+={0,2}$/)
    assert.ok(!token.includes('+'))
    assert.ok(!token.includes('/'))
  }
})

test('常见 6 位码推广 token 长度 ≤ 40', () => {
  const token = encodeCompactPromo('2DARM4', T)
  assert.ok(token.length <= 40, `length=${token.length}`)
})

test('空/非法入参返回空串', () => {
  assert.equal(encodeCompactPromo('', T), '')
  assert.equal(encodeCompactPromo('ABC', T), '')
  assert.equal(encodeCompactPromo('A'.repeat(13), T), '')
  assert.equal(encodeCompactPromo('AB CD', T), '')
  assert.equal(encodeCompactPromo('2DARM4', ''), '')
  assert.equal(encodeCompactPromo('2DARM4', 'A'), '')
  assert.equal(encodeCompactPromo('2DARM4', 'A7B'), '')
  assert.equal(encodeCompactPromo('2DARM4', 'A$'), '')
  assert.equal(encodeCompactTarget(''), '')
  assert.equal(decodeCompactTarget(''), '')
  assert.equal(decodeCompactTarget('short'), '')
  assert.equal(decodeCompactTarget('!'.repeat(32)), '')
})

test('旧版 6 字节时间戳 token 仍按原目标解码', () => {
  // 旧格式 token 已经随推广链接分享出去，升级后必须继续可用。
  assert.equal(
    decodeCompactTarget('_Ru9q3SC1KxkFG8O_nvBOlnOODN1AYPF'),
    '/c/2DARM4/reg?t=1762300000000',
  )
  assert.equal(
    decodeCompactTarget(
      'vzCLKAXXZThCKjoDbHMb3LPdtYB5u-Jy7Zaha8NiP1AGuzQyi3_mlp1uJaX8p1zUvgRN_YnF14M=',
    ),
    '/c/2DARM4/myteam/detail?level=1&t=1762300000000',
  )
  assert.equal(
    decodeCompactTarget(
      '67We5oQw1OZHtaJ0nDOzGRNs1xmN02lfGCA_oiuXSC5xAsN0UTF9BeTTkGA13xcLTKX-9yL7UjE=',
    ),
    '/c/2DARM4/login?redirect=%2Fproduct',
  )
})

test('旧版 13 位 t 重新编码后原样还原', () => {
  const target = '/c/2DARM4/reg?t=1762300000000'
  const token = encodeCompactTarget(target)
  assert.equal(decodeCompactTarget(token), target)
})
