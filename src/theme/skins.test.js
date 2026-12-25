import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import test from 'node:test'

import { DEFAULT_SKIN, skins } from './skins.js'
import { themes } from './themes.js'
import { tenants } from './tenants.js'
import { SUPPORTED_LOCALES } from '../i18n/locales.js'
import { skinFaviconPath } from './favicon.js'
import { applySkinHead } from './head.js'

const root = fileURLToPath(new URL('../../', import.meta.url))
const srcDir = path.join(root, 'src')

/** 与 applyTheme / 页面消费方约定的主题 token（漏一个就是某处颜色不生效）。 */
const REQUIRED_COLORS = ['primary', 'pageBg', 'cardBg', 'text', 'textMuted', 'accent']
const REQUIRED_GRADIENTS = ['btn']

test('默认皮肤存在，且每个皮肤的四层引用都能解析', () => {
  assert.ok(skins[DEFAULT_SKIN], `DEFAULT_SKIN=${DEFAULT_SKIN} 不在 skins 里`)

  for (const [id, skin] of Object.entries(skins)) {
    assert.ok(themes[skin.themeId], `${id} 引用了不存在的主题 ${skin.themeId}`)
    assert.ok(tenants[skin.tenantId], `${id} 引用了不存在的租户 ${skin.tenantId}`)
    assert.equal(skin.layoutId, 'skinSix', `${id} 的布局应为 skinSix（本项目唯一布局）`)
    assert.ok(skin.appTitle, `${id} 缺少 appTitle`)
    assert.ok(skin.brandName, `${id} 缺少 brandName`)
    assert.ok(skin.brandMark, `${id} 缺少 brandMark`)
    assert.ok(
      SUPPORTED_LOCALES.includes(skin.locale),
      `${id} 的 locale=${skin.locale} 不在 SUPPORTED_LOCALES（${SUPPORTED_LOCALES.join(', ')}）`,
    )
  }
})

test('每个主题的必需 token 齐全', () => {
  for (const [id, theme] of Object.entries(themes)) {
    for (const token of REQUIRED_COLORS) {
      assert.ok(theme.colors?.[token], `${id} 主题缺少 colors.${token}`)
    }
    for (const token of REQUIRED_GRADIENTS) {
      assert.ok(theme.gradient?.[token], `${id} 主题缺少 gradient.${token}`)
    }
  }
})

test('每个皮肤的资源目录与 favicon 都已落盘（漏了会静默回退空串）', () => {
  for (const [id, skin] of Object.entries(skins)) {
    const assetDir = skin.assetDir || skin.themeId || id
    const dir = path.join(srcDir, 'assets/skin', assetDir)
    assert.ok(existsSync(dir), `${id} 的资源目录不存在：${path.relative(root, dir)}`)
    assert.ok(readdirSync(dir).length > 0, `${id} 的资源目录是空的：${path.relative(root, dir)}`)

    const favicon = path.join(
      root,
      'public',
      skinFaviconPath(id).replace(/^\/+/, '').replace(/\?.*$/, ''),
    )
    assert.ok(existsSync(favicon), `${id} 的 favicon 不存在：${path.relative(root, favicon)}`)
  }
})

test('构建期 head 按皮肤改写 title / html lang / data-skin / favicon', () => {
  const html = readFileSync(path.join(root, 'index.html'), 'utf8')
  for (const [id, skin] of Object.entries(skins)) {
    const out = applySkinHead(html, id)
    assert.ok(out.includes(`<html lang="${skin.locale}"`), `${id} 的 html lang 未改写`)
    assert.ok(out.includes(`data-skin="${id}"`), `${id} 的 data-skin 未改写`)
    assert.ok(out.includes(`<title>${skin.appTitle}</title>`), `${id} 的 title 未改写`)
    assert.ok(out.includes(skinFaviconPath(id)), `${id} 的 favicon 未改写`)
  }
})

test('未知皮肤回落到默认皮肤（title / lang / data-skin / favicon 一致，不能拼出 404 路径）', () => {
  const html = readFileSync(path.join(root, 'index.html'), 'utf8')
  const fallback = skins[DEFAULT_SKIN]
  const out = applySkinHead(html, 'blueblack')
  assert.ok(out.includes(`<html lang="${fallback.locale}"`))
  assert.ok(out.includes(`data-skin="${DEFAULT_SKIN}"`))
  assert.ok(out.includes(`<title>${fallback.appTitle}</title>`))
  assert.ok(out.includes(skinFaviconPath(DEFAULT_SKIN)))
  assert.ok(!out.includes('/skin/blueblack/logo.png'))
})
