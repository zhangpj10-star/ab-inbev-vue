import assert from 'node:assert/strict'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import test from 'node:test'

import { DEFAULT_SKIN, skins } from '../theme/skins.js'
import { skinFaviconPath } from '../theme/favicon.js'

/**
 * 资源清单守卫（规划书 §8）：`$asset()` / `assetUrl()` 查不到返回**空串**
 * 且不报错 —— 一张图标丢了的表现是「按钮/图标直接消失」，构建绿、测试绿，
 * 只有肉眼能发现。这里把「引用的图必须存在」「目录里的图必须被引用」
 * 「favicon 引用一致」变成断言，并且**每个皮肤各查一遍**。
 *
 * 做法是读源文本（不 import）：`utils/asset.js` 依赖 Vite 的 import.meta.glob，
 * `node --test` 跑不起来；而我们要钉的恰好是调用处的字面量路径。
 * 解析顺序与 `assetUrl()` 的查找顺序一致（见 src/utils/asset.js）。
 */

const root = fileURLToPath(new URL('../../', import.meta.url))
const srcDir = path.join(root, 'src')

/** 每个皮肤的资源目录：与 `resolveAssetDir()` 的 assetDir > themeId > skin 一致。 */
const skinDirs = Object.entries(skins).map(([id, config]) => ({
  id,
  dir: path.join(srcDir, 'assets/skin', config.assetDir || config.themeId || id),
}))

/** assetUrl 能解析的扩展名（import.meta.glob 的清单，见 utils/asset.js）。 */
const ASSET_EXT = /\.(png|jpe?g|gif|svg|webp|ico)$/i

const sourceFiles = (dir, out = []) => {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name)
    if (statSync(full).isDirectory()) sourceFiles(full, out)
    else if (/\.(vue|js)$/.test(name) && !name.endsWith('.test.js')) out.push(full)
  }
  return out
}

/** 扫出一处源文件里所有 `assetUrl('…')` / `$asset('…')` 的字面量路径。 */
const assetRefs = (source) => {
  const refs = []
  const re = /(?:\bassetUrl|\$asset)\(\s*'([^']+)'\s*\)/g
  let match
  while ((match = re.exec(source)) !== null) refs.push(match[1])
  return refs
}

/**
 * 只在指定皮肤目录内查找（不回落到共享目录）。
 *
 * 新皮肤必须自带一整套图：如果允许回落，少放的图会被共享兜底悄悄补上，
 * 换到没有兜底的生产环境就是空白。落盘顺序与 assetUrl 相同。
 */
const resolveInSkin = (skinDir, ref) => {
  const p = String(ref || '').replace(/^\/+/, '')
  const rel = p.replace(/^img\//, '')
  const candidates = [
    path.join(skinDir, p),
    path.join(skinDir, 'img', rel),
    path.join(skinDir, 'img/common', rel),
  ]
  return candidates.find((candidate) => existsSync(candidate)) || null
}

const refs = new Map() // 引用字面量 -> 出现位置（报错用）
for (const file of sourceFiles(srcDir)) {
  for (const ref of assetRefs(readFileSync(file, 'utf8'))) {
    if (!refs.has(ref)) refs.set(ref, [])
    refs.get(ref).push(path.relative(root, file))
  }
}

test('每个皮肤都能解析全部 $asset()/assetUrl() 引用（不得静默返回空串）', () => {
  for (const { id, dir } of skinDirs) {
    for (const [ref, where] of refs) {
      if (/^https?:\/\//i.test(ref) || ref.startsWith('/')) continue // 服务器路径：不由打包资源解析
      assert.ok(ASSET_EXT.test(ref), `${where[0]} 引用的 ${ref} 扩展名不在 assetUrl 支持清单里`)
      assert.ok(
        resolveInSkin(dir, ref),
        `${id} 皮肤缺少 ${ref}（${where.join(', ')} 引用）。` +
          `assetUrl 会返回空串，图直接消失且不报错；请从同名皮肤复制或补占位图`,
      )
    }
  }
})

test('每个皮肤目录里的资源都被引用（没有孤儿图）', () => {
  for (const { id, dir } of skinDirs) {
    const referenced = new Set()
    for (const ref of refs.keys()) {
      const resolved = resolveInSkin(dir, ref)
      if (resolved) referenced.add(path.resolve(resolved))
    }

    const orphans = []
    const walk = (current) => {
      for (const name of readdirSync(current)) {
        const full = path.join(current, name)
        if (statSync(full).isDirectory()) walk(full)
        else if (ASSET_EXT.test(name) && !referenced.has(path.resolve(full))) {
          orphans.push(path.relative(root, full))
        }
      }
    }
    walk(dir)
    assert.deepEqual(
      orphans,
      [],
      `${id} 皮肤目录里有没被任何 $asset()/assetUrl() 引用的图：${orphans.join(', ')}。` +
        `要么接线（推荐，参考 product/photo-fallback-room-2/3 的轮换用法），要么删除。`,
    )
  }
})

test('每个皮肤的 favicon 都已落盘，index.html 默认指向默认皮肤', () => {
  for (const { id } of skinDirs) {
    const href = skinFaviconPath(id)
    const favicon = path.join(root, 'public', href.replace(/^\/+/, '').replace(/\?.*$/, ''))
    assert.ok(existsSync(favicon), `${id} 的 favicon 不存在：${path.relative(root, favicon)}`)
  }

  const html = readFileSync(path.join(root, 'index.html'), 'utf8')
  const match = html.match(/<link[^>]+rel="icon"[^>]+href="([^"]+)"/)
  assert.ok(match, 'index.html 里没有 favicon link')
  assert.equal(match[1], skinFaviconPath(DEFAULT_SKIN))
  assert.ok(
    html.includes('skin-head'),
    'index.html 注释里缺少构建期 head 注入说明（vite.config 的 skin-head）',
  )
})
