import assert from 'node:assert/strict'
import test from 'node:test'

import { BAND_ALL, PRODUCT_BANDS, bandOf, groupByBand, matchesBand } from './productBands.js'

// 区间是「左开右闭」：边界值必须只落进一个档，且是按 min < price <= max 判的。
// 这些数字是 chips 文案与分组标题共用的，改一个就同时改两处展示。
test('边界值按左开右闭归档', () => {
  assert.equal(bandOf(0.01)?.key, 'essential')
  assert.equal(bandOf(200)?.key, 'essential')
  assert.equal(bandOf(200.01)?.key, 'standard')
  assert.equal(bandOf(1000)?.key, 'standard')
  assert.equal(bandOf(1000.01)?.key, 'pro')
  assert.equal(bandOf(5000)?.key, 'pro')
  assert.equal(bandOf(5000.01)?.key, 'signature')
  assert.equal(bandOf(99999)?.key, 'signature')
})

// 后端价格是字符串（"200.00"），归档前必须转数值——按字符串比较会静默排错组。
test('字符串价格照常归档', () => {
  assert.equal(bandOf('200.00')?.key, 'essential')
  assert.equal(bandOf('600')?.key, 'standard')
  assert.equal(bandOf('15000.00')?.key, 'signature')
})

test('非法价格不落档', () => {
  assert.equal(bandOf(0), null)
  assert.equal(bandOf(-5), null)
  assert.equal(bandOf(''), null)
  assert.equal(bandOf(undefined), null)
  assert.equal(bandOf('abc'), null)
})

test('四个分档首尾相接且互不重叠', () => {
  assert.equal(PRODUCT_BANDS.length, 4)
  for (let i = 1; i < PRODUCT_BANDS.length; i += 1) {
    assert.equal(PRODUCT_BANDS[i].min, PRODUCT_BANDS[i - 1].max)
  }
})

test('matchesBand：all 恒命中，其余按档', () => {
  assert.equal(matchesBand('9999', BAND_ALL), true)
  assert.equal(matchesBand('abc', BAND_ALL), true)
  assert.equal(matchesBand('150', 'essential'), true)
  assert.equal(matchesBand('150', 'pro'), false)
})

test('groupByBand：保持分档顺序、空组不输出、非法价格被丢弃', () => {
  const groups = groupByBand([
    { id: 'a', price: '15000' },
    { id: 'b', price: '100' },
    { id: 'c', price: '600' },
    { id: 'd', price: '' },
  ])
  assert.deepEqual(
    groups.map((group) => [group.band.key, group.items.map((item) => item.id)]),
    [
      ['essential', ['b']],
      ['standard', ['c']],
      ['signature', ['a']],
    ],
  )
})
