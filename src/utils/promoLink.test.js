import assert from 'node:assert/strict'
import test from 'node:test'

import {
  PROMO_LINK_STORAGE_PREFIX,
  clearPromoLink,
  readPromoLink,
  writePromoLink,
} from './promoLink.js'

/** 内存版 localStorage，够这几个纯函数用。 */
function memoryStorage() {
  const rows = new Map()
  return {
    getItem: (key) => (rows.has(key) ? rows.get(key) : null),
    setItem: (key, value) => void rows.set(key, String(value)),
    removeItem: (key) => void rows.delete(key),
  }
}

test('保存后能按邀请码读回 t 和短链', () => {
  const storage = memoryStorage()
  writePromoLink(storage, 'ABC123', 'Xy', 'https://s.example.com/abc123')
  assert.deepEqual(readPromoLink(storage, 'ABC123'), {
    t: 'Xy',
    url: 'https://s.example.com/abc123',
  })
})

test('邀请码不同时不复用上一个人的快照', () => {
  const storage = memoryStorage()
  writePromoLink(storage, 'ABC123', 'Xy', 'https://s.example.com/abc123')
  assert.equal(readPromoLink(storage, 'ZZZ999'), null)
})

test('换账号再换回来，各人的快照都还在', () => {
  const storage = memoryStorage()
  writePromoLink(storage, 'ABC123', 'Xy', 'https://s.example.com/abc123')
  writePromoLink(storage, 'ZZZ999', 'Qw', 'https://s.example.com/zzz999')
  assert.deepEqual(readPromoLink(storage, 'ABC123'), {
    t: 'Xy',
    url: 'https://s.example.com/abc123',
  })
  assert.deepEqual(readPromoLink(storage, 'ZZZ999'), {
    t: 'Qw',
    url: 'https://s.example.com/zzz999',
  })
})

test('坏 JSON 或非法 t 当作没有缓存', () => {
  const storage = memoryStorage()
  storage.setItem(`${PROMO_LINK_STORAGE_PREFIX}ABC123`, '{')
  assert.equal(readPromoLink(storage, 'ABC123'), null)

  storage.setItem(`${PROMO_LINK_STORAGE_PREFIX}ABC123`, JSON.stringify({ code: 'ABC123', t: 'x' }))
  assert.equal(readPromoLink(storage, 'ABC123'), null)
})

test('非 http(s) 的短链只保留 t', () => {
  const storage = memoryStorage()
  storage.setItem(
    `${PROMO_LINK_STORAGE_PREFIX}ABC123`,
    JSON.stringify({ code: 'ABC123', t: 'Xy', url: 'javascript:alert(1)' }),
  )
  assert.deepEqual(readPromoLink(storage, 'ABC123'), { t: 'Xy', url: '' })
})

test('非法 t 或非 http(s) 地址不写进快照', () => {
  const storage = memoryStorage()
  writePromoLink(storage, 'ABC123', 'x', 'https://s.example.com/abc123')
  assert.equal(readPromoLink(storage, 'ABC123'), null)

  writePromoLink(storage, 'ABC123', 'Xy', 'javascript:alert(1)')
  assert.deepEqual(readPromoLink(storage, 'ABC123'), { t: 'Xy', url: '' })
})

test('点刷新只清自己的快照，不影响别的账号', () => {
  const storage = memoryStorage()
  writePromoLink(storage, 'ABC123', 'Xy', 'https://s.example.com/abc123')
  writePromoLink(storage, 'ZZZ999', 'Qw', 'https://s.example.com/zzz999')
  clearPromoLink(storage, 'ABC123')
  assert.equal(readPromoLink(storage, 'ABC123'), null)
  assert.deepEqual(readPromoLink(storage, 'ZZZ999'), {
    t: 'Qw',
    url: 'https://s.example.com/zzz999',
  })
})

test('没有 localStorage 时静默降级', () => {
  assert.equal(readPromoLink(null, 'ABC123'), null)
  assert.doesNotThrow(() => writePromoLink(null, 'ABC123', 'Xy'))
  assert.doesNotThrow(() => clearPromoLink(null, 'ABC123'))
})
