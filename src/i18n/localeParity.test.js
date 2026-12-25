import assert from 'node:assert/strict'
import test from 'node:test'

import { SUPPORTED_LOCALES } from './locales.js'

/**
 * 语言模块一致性守卫。
 *
 * vue-i18n 的 `fallbackLocale: 'en'` 会把缺失的 key 静默回落成英文 —— 页面不报错，
 * 只是孟加拉语站点里突然出现一句英文。这里把「key 必须齐、占位符必须齐、不能出现
 * 空文案」变成断言，新增语言/改文案时先跑 `pnpm run test`。
 */

/** 允许为空的 key：与 en 保持一致的纯装饰占位（见 en 模块同名字段）。 */
const EMPTY_ALLOWED = new Set(['wallet.fundFlow.accent'])

/** 递归展开成 `a.b.c -> value`，数组也按对象下标展开（当前模块没有数组）。 */
function flatten(source, prefix = '', out = new Map()) {
  for (const [key, value] of Object.entries(source)) {
    const path = prefix ? `${prefix}.${key}` : key
    if (value && typeof value === 'object') flatten(value, path, out)
    else out.set(path, value)
  }
  return out
}

/** 提取文案里的命名占位符，如 `{amount}`。 */
function placeholders(text) {
  return [...String(text).matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort()
}

async function loadLocale(locale) {
  const module = await import(`./modules/${locale}/index.js`)
  return module.default
}

const en = await loadLocale('en')
const enLeaves = flatten(en)
const locales = new Map()
for (const locale of SUPPORTED_LOCALES) {
  locales.set(locale, flatten(await loadLocale(locale)))
}

test('每种已支持语言都有文案模块，且 key 与 en 完全一致', () => {
  for (const [locale, leaves] of locales) {
    const missing = [...enLeaves.keys()].filter((key) => !leaves.has(key))
    const extra = [...leaves.keys()].filter((key) => !enLeaves.has(key))
    assert.deepEqual(missing, [], `${locale} 缺少 key：${missing.join(', ')}`)
    assert.deepEqual(extra, [], `${locale} 多出 en 没有的 key：${extra.join(', ')}`)
  }
})

test('每个 key 的占位符集合与 en 一致（漏了会显示成空白金额/天数）', () => {
  for (const [locale, leaves] of locales) {
    for (const [key, value] of enLeaves) {
      assert.deepEqual(
        placeholders(leaves.get(key)),
        placeholders(value),
        `${locale} 的 ${key} 占位符与 en 不一致`,
      )
    }
  }
})

test('除约定占位外不允许空文案', () => {
  for (const [locale, leaves] of locales) {
    for (const [key, value] of leaves) {
      if (EMPTY_ALLOWED.has(key)) continue
      assert.equal(typeof value, 'string', `${locale} 的 ${key} 不是字符串`)
      assert.ok(String(value).trim(), `${locale} 的 ${key} 是空文案`)
    }
  }
})

test('共享语言模块不残留旧品牌与菲律宾市场文案（品牌名由 skin 注入）', () => {
  // 多个皮肤共用 en / bn / fr：品牌名必须走 skin 配置的 {brand} 占位，不能写死。
  // 这些词会直接误导会员：旧皮肤品牌、菲律宾之外的电子钱包/比索语境。
  const banned = [
    'Shell',
    'Coca-Cola',
    'GCash',
    'Maya',
    'peso',
    'cowork',
    'AB InBev',
    'Budweiser',
    'Philips',
    'Rolex',
    'Starbucks',
  ]
  for (const [locale, leaves] of locales) {
    assert.ok(String(leaves.get('common.brand')).trim(), `${locale} 的通用品牌名不能为空`)
    for (const [key, value] of leaves) {
      const text = String(value)
      for (const word of banned) {
        assert.ok(
          !text.toLowerCase().includes(word.toLowerCase()),
          `${locale} 的 ${key} 仍包含 ${word}：${text.slice(0, 60)}`,
        )
      }
    }
  }
})
