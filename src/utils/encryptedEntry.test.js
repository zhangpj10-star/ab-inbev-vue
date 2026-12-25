import assert from 'node:assert/strict'
import test from 'node:test'

import { decodeCompactTarget } from './compactEntry.js'
import {
  buildEntryPath,
  buildPromoEntryPath,
  isInternalTarget,
  isPromoTag,
  nextTag,
} from './encryptedEntry.js'

const T = 'A7'

// `/e/` 入口的目标校验与链接构建。

test('合法站内目标通过', () => {
  assert.equal(isInternalTarget('/reg?c=2DARM4&t=1762300000000'), true)
  assert.equal(isInternalTarget('/c/2DARM4/reg?t=1762300000000'), true)
  assert.equal(isInternalTarget('/myteam/detail?level=1'), true)
  assert.equal(isInternalTarget('/product'), true)
})

test('外部 URL、协议相对、scheme、/e/ 递归、反斜杠、空串拒绝', () => {
  assert.equal(isInternalTarget('http://evil.example/x'), false)
  assert.equal(isInternalTarget('https://evil.example/x'), false)
  assert.equal(isInternalTarget('javascript:alert(1)'), false)
  assert.equal(isInternalTarget('//evil.example/x'), false)
  assert.equal(isInternalTarget('/\\evil.example/x'), false)
  assert.equal(isInternalTarget('/path\\with\\backslash'), false)
  assert.equal(isInternalTarget('/e/AbCdEf0123456789_-xyzQ'), false)
  assert.equal(isInternalTarget('/E/AbCdEf0123456789_-xyzQ'), false)
  assert.equal(isInternalTarget('/e?x=1'), false)
  assert.equal(isInternalTarget('/e#x'), false)
  assert.equal(isInternalTarget(''), false)
  assert.equal(isInternalTarget(null), false)
  assert.equal(isInternalTarget(`/${'a'.repeat(2048)}`), false)
  assert.equal(isInternalTarget('/bad\npath'), false)
})

test('百分号编码绕过全部拒绝', () => {
  assert.equal(isInternalTarget('/%2f%2fevil.com'), false)
  assert.equal(isInternalTarget('/%5cevil.com'), false)
  assert.equal(isInternalTarget('/%5c%5cevil.com'), false)
  assert.equal(isInternalTarget('/%2e%2e/evil'), false)
  assert.equal(isInternalTarget('/e%2fabc'), false)
  assert.equal(isInternalTarget('/%65/abc'), false)
  assert.equal(isInternalTarget('/%00'), false)
  assert.equal(isInternalTarget('/%0a'), false)
  // 双层编码（3 轮解码后到 //evil.com）
  assert.equal(isInternalTarget('/%252f%252fevil.com'), false)
  // 非法百分号编码
  assert.equal(isInternalTarget('/100%'), false)
  // 普通 query 的空格编码不能被误伤
  assert.equal(isInternalTarget('/myteam/detail?level=1&name=A%20B'), true)
  assert.equal(isInternalTarget('/myteam/detail?level=1&name=%E4%B8%AD'), true)
  // 点段（含编码后的点段）
  assert.equal(isInternalTarget('/./product'), false)
  assert.equal(isInternalTarget('/a/../product'), false)
})

test('buildEntryPath 生成 /e/... 且解密回原目标', () => {
  const target = `/c/2DARM4/reg?t=${T}`
  const path = buildEntryPath(target)

  assert.match(path, /^\/e\/[A-Za-z0-9_-]+={0,2}$/)
  assert.equal(decodeCompactTarget(path.slice('/e/'.length)), target)
  assert.equal(buildEntryPath('http://evil.example/x'), '')
})

test('buildPromoEntryPath 解密后是 /c/{code}/reg?t=...', () => {
  const path = buildPromoEntryPath('2DARM4', T)

  assert.match(path, /^\/e\/[A-Za-z0-9_-]+={0,2}$/)
  assert.ok(path.length <= 40, `length=${path.length}`)
  assert.equal(decodeCompactTarget(path.slice('/e/'.length)), `/c/2DARM4/reg?t=${T}`)
})

test('buildPromoEntryPath 保留邀请码大小写，不同 t 不同密文', () => {
  const a = buildPromoEntryPath('2DArM4', T)
  const b = buildPromoEntryPath('2DArM4', 'b9')

  assert.equal(decodeCompactTarget(a.slice('/e/'.length)), `/c/2DArM4/reg?t=${T}`)
  assert.notEqual(a, b)
})

test('buildPromoEntryPath 非法入参返回空串', () => {
  assert.equal(buildPromoEntryPath('ABC', T), '')
  assert.equal(buildPromoEntryPath('AB CD', T), '')
  assert.equal(buildPromoEntryPath('2DARM4', '123'), '')
  assert.equal(buildPromoEntryPath('2DARM4', 'A'), '')
  assert.equal(buildPromoEntryPath('2DARM4', 'A7B'), '')
  assert.equal(buildPromoEntryPath('2DARM4', 'A$'), '')
  assert.equal(buildPromoEntryPath('', T), '')
})

test('nextTag 返回 2 位字母数字，且与上一次不同', () => {
  let previous = ''
  for (let i = 0; i < 200; i++) {
    const tag = nextTag(previous)
    assert.equal(isPromoTag(tag), true, tag)
    assert.notEqual(tag, previous)
    previous = tag
  }
})
