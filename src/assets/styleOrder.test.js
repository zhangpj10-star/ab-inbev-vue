import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import test from 'node:test'

/**
 * 样式加载顺序守卫：
 *
 * Vant 的 `index.css` 自带 `body { font-family: var(--van-base-font) }`（系统字体栈），
 * 与 common.scss 的 `body { font-family: var(--font-sans) }` 同优先级 —— 后加载的赢。
 * 曾经它排在自有样式之后，全站（含登录/注册页字标）被拉回系统字体：Geist 装了也用
 * 不上，构建、单测全绿，只有肉眼能发现。这里钉住两处：
 * 1. bootstrap.js 里 vant 必须早于 common.scss；
 * 2. tokens.scss 把 `--van-base-font` 重定向到 `--font-sans`（Vant 组件跟随全站字体）。
 *
 * 读源文本断言（不 import）：测的本来就是 import 语句与 :root 定义里的字面量。
 */

const root = fileURLToPath(new URL('../../', import.meta.url))
const bootstrapSource = readFileSync(path.join(root, 'src/bootstrap.js'), 'utf8')
const tokensSource = readFileSync(path.join(root, 'src/assets/styles/tokens.scss'), 'utf8')

test('vant 的 index.css 必须写在自有样式之前（否则 body 字体被系统栈覆盖）', () => {
  const vantAt = bootstrapSource.indexOf("import 'vant/lib/index.css'")
  const commonAt = bootstrapSource.indexOf("import '@/assets/styles/common.scss'")
  assert.notEqual(vantAt, -1, "bootstrap.js 应引入 'vant/lib/index.css'")
  assert.notEqual(commonAt, -1, "bootstrap.js 应引入 '@/assets/styles/common.scss'")
  assert.ok(vantAt < commonAt, 'vant 样式必须先于 common.scss 加载，见本文件头注释')
})

test('tokens.scss 把 --van-base-font 重定向到 --font-sans', () => {
  assert.match(tokensSource, /--van-base-font:\s*var\(--font-sans\);/)
})
