/**
 * 已落地的界面语言清单。
 *
 * 只放语言代码：这里没有 import，`node --test`（语言一致性守卫）与 i18n 装配
 * 可以共用，不会把 vue-i18n 拉进测试进程。新增语言时同时补
 * `src/i18n/modules/{locale}/index.js` 并加进本数组。
 */
export const SUPPORTED_LOCALES = ['en', 'bn', 'fr', 'vi']
