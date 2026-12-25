/**
 * 「只读皮肤组合」的轻量入口。
 *
 * 单独一个文件的原因：`@/theme`（index.js）会连布局注册表一起拉进来，而布局
 * 注册表会 import 各页面组件 —— 组件再回头 import `@/theme` 就成环了。
 * 组件只想知道「当前是什么皮肤/布局」，走这里。
 *
 * **这里只是再导出**，实现（含解析优先级）全在 skins.js 一处：皮肤解析规则
 * 改一处就够，不会出现「主题读了新规则、资源目录还按老规则找图」的分叉。
 */
export {
  resolveSkin,
  getSkinConfig,
  resolveLayoutId,
  resolveLocale,
  resolveAppTitle,
  resolveBrandName,
  resolveBrandMark,
} from './skins'
