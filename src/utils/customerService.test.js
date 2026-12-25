import assert from 'node:assert/strict'
import test from 'node:test'

import {
  isUsableCustomerService,
  mapCustomerService,
  mapCustomerServiceList,
  resolveCustomerServiceLink,
  sortCustomerServiceList,
} from './customerService.js'

// 后端两种形态都出现过：数组（取第一条非空）与已经挑好的字符串。
// 只认其中一种的后果是「接口返回了地址、页面上一条渠道都没有」。
test('resolveCustomerServiceLink：数组取第一条非空，字符串 trim', () => {
  assert.equal(
    resolveCustomerServiceLink(['', '  https://t.me/a  ', 'https://t.me/b']),
    'https://t.me/a',
  )
  assert.equal(resolveCustomerServiceLink('  https://wa.me/1  '), 'https://wa.me/1')
  assert.equal(resolveCustomerServiceLink([]), '')
  assert.equal(resolveCustomerServiceLink(null), '')
})

// 缺名或缺链接的行直接过滤：留在列表里就是一个点了打不开的死入口。
test('mapCustomerServiceList：缺名/缺链接过滤，其余保留', () => {
  const list = [
    {
      customerServiceId: 1,
      customerServiceName: 'Telegram Group',
      customerServiceLink: 'https://t.me/x',
    },
    { customerServiceId: 2, customerServiceName: '', customerServiceLink: 'https://t.me/y' },
    { customerServiceId: 3, customerServiceName: 'WhatsApp', customerServiceLink: '' },
  ]
  const mapped = mapCustomerServiceList(list)
  assert.equal(mapped.length, 1)
  assert.equal(mapped[0].name, 'Telegram Group')
  assert.equal(mapped[0].url, 'https://t.me/x')
  assert.equal(mapped[0].id, '1')
})

// 客服页排序：人工优先 + sort 升序（规划书 §4.4.21）。
// 首页弹窗接口不排序（沿用 java01-vue），sort: false 时必须原样保留后端顺序。
test('mapCustomerServiceList：sort 开关', () => {
  const list = [
    { customerServiceId: 1, customerServiceName: 'Bot', customerServiceLink: 'https://a', sort: 1 },
    {
      customerServiceId: 2,
      customerServiceName: 'Human',
      customerServiceLink: 'https://b',
      sort: 9,
      isAgent: 1,
    },
    {
      customerServiceId: 3,
      customerServiceName: 'Later',
      customerServiceLink: 'https://c',
      sort: 5,
    },
  ]
  assert.deepEqual(
    mapCustomerServiceList(list, { sort: true }).map((i) => i.name),
    ['Human', 'Bot', 'Later'],
  )
  assert.deepEqual(
    mapCustomerServiceList(list).map((i) => i.name),
    ['Bot', 'Human', 'Later'],
  )
})

test('排序纯函数：isAgent 降序优先于 sort；不改原数组', () => {
  const list = [
    { name: 'a', url: 'u', sort: 2, isAgent: false },
    { name: 'b', url: 'u', sort: 9, isAgent: true },
  ]
  const sorted = sortCustomerServiceList(list)
  assert.deepEqual(
    sorted.map((i) => i.name),
    ['b', 'a'],
  )
  assert.equal(list[0].name, 'a')
})

test('mapCustomerService：isAgent 只认 1；缺字段得安全默认值', () => {
  assert.equal(mapCustomerService({ isAgent: 1 }).isAgent, true)
  assert.equal(mapCustomerService({ isAgent: '0' }).isAgent, false)
  assert.equal(mapCustomerService({}).isAgent, false)
  assert.equal(mapCustomerService({}).url, '')
  assert.equal(mapCustomerService({}).name, '')
  assert.equal(mapCustomerService({}).sort, 0)
  assert.equal(isUsableCustomerService({ name: 'x', url: '' }), false)
})
