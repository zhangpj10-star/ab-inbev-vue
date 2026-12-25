import assert from 'node:assert/strict'
import test from 'node:test'

import { resolveSiteCode, SITE_CODE_SEGMENT, stripSiteCode, withSiteCode } from './sitePath.js'

// 邀请码路径前缀的纯函数：新链接 `/c/2DARM4/reg`，老链接 `?c=` 继续可用。
// 邀请码大小写敏感，这里只验证拼路径，不做任何大小写改写。

test('拼出注册页前缀路径', () => {
  assert.equal(withSiteCode('2DARM4', '/reg'), '/c/2DARM4/reg')
})

test('根路径不带结尾斜杠', () => {
  assert.equal(withSiteCode('2DARM4', '/'), '/c/2DARM4')
  assert.equal(withSiteCode('2DARM4'), '/c/2DARM4')
})

test('邀请码大小写原样保留', () => {
  assert.equal(withSiteCode('2DArM4', '/reg'), '/c/2DArM4/reg')
  assert.equal(withSiteCode('abcDEF', '/'), '/c/abcDEF')
})

test('特殊字符按 encodeURIComponent 编码', () => {
  assert.equal(withSiteCode('A B/C', '/reg'), '/c/A%20B%2FC/reg')
})

test('空邀请码原样返回 path', () => {
  assert.equal(withSiteCode('', '/product'), '/product')
  assert.equal(withSiteCode(undefined, '/'), '/')
  assert.equal(withSiteCode(null, '/reg'), '/reg')
})

test('去掉前缀后还原老路径', () => {
  assert.equal(stripSiteCode('/c/2DARM4/product'), '/product')
  assert.equal(stripSiteCode('/c/2DARM4/myteam/detail'), '/myteam/detail')
})

test('前缀首页还原成根路径', () => {
  assert.equal(stripSiteCode('/c/2DARM4/'), '/')
  assert.equal(stripSiteCode('/c/2DARM4'), '/')
})

test('段名 c 大小写不敏感，邀请码本身不动', () => {
  assert.equal(stripSiteCode('/C/2DARM4/product'), '/product')
  assert.equal(stripSiteCode('/C/2DArM4'), '/')
  // 只有段名 c 不区分大小写；不是这个段时原样返回。
  assert.equal(stripSiteCode('/X/2DARM4/product'), '/X/2DARM4/product')
})

test('没有前缀时原样返回', () => {
  assert.equal(stripSiteCode('/product'), '/product')
  assert.equal(stripSiteCode('/'), '/')
  assert.equal(stripSiteCode(''), '')
})

test('前缀段名与 helper 使用同一常量', () => {
  assert.equal(SITE_CODE_SEGMENT, 'c')
  assert.equal(withSiteCode('X', '/reg'), `/c/X/reg`)
})

test('resolveSiteCode 优先级：path → query → current → stored', () => {
  assert.deepEqual(
    resolveSiteCode({
      pathCode: 'PATH01',
      queryCode: 'QUERY1',
      currentCode: 'CUR001',
      storedCode: 'STORE1',
    }),
    { code: 'PATH01', source: 'path' },
  )
  assert.deepEqual(
    resolveSiteCode({ queryCode: 'QUERY1', currentCode: 'CUR001', storedCode: 'STORE1' }),
    { code: 'QUERY1', source: 'query' },
  )
  assert.deepEqual(resolveSiteCode({ currentCode: 'CUR001', storedCode: 'STORE1' }), {
    code: 'CUR001',
    source: 'current',
  })
  assert.deepEqual(resolveSiteCode({ storedCode: 'STORE1' }), {
    code: 'STORE1',
    source: 'stored',
  })
  assert.deepEqual(resolveSiteCode({}), { code: '', source: 'none' })
})

test('resolveSiteCode 去空白但保留大小写，空参数回落 none', () => {
  assert.deepEqual(resolveSiteCode({ queryCode: ' 2DArM4 ' }), {
    code: '2DArM4',
    source: 'query',
  })
  assert.deepEqual(resolveSiteCode({ pathCode: '  ' }), { code: '', source: 'none' })
  assert.deepEqual(resolveSiteCode(), { code: '', source: 'none' })
})
