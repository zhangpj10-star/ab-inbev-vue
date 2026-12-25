// Application bootstrap. main.js resolves the site's skin first and then
// imports this module, so initTheme() below already sees the right skin.
import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import i18n from './i18n'
import { initTheme } from '@/theme'
import { assetUrl } from '@/utils/asset'
import { formatMoney } from '@/utils/tenant'
import { useAppStore } from '@/stores/app'
import { initRem } from '@/utils/resize'

// 自托管字体（latin + latin-ext 子集；孟加拉文与 ৳ 回落系统 Noto Sans Bengali）。
import '@/assets/styles/fonts.scss'
// vant 的 index.css 必须排在自有样式**之前**：它自带一条
// `body { font-family: var(--van-base-font) }`（系统字体栈），与 common.scss 的
// `body { font-family: var(--font-sans) }` 同优先级 —— 后加载的赢。放后面会把
// 全站字体（含登录页字标）整体拉回系统栈，Geist 装了也用不上。
import 'vant/lib/index.css'
// tokens.scss 由 common.scss @use 引入（单独 import 会重复产出一份 :root）。
import '@/assets/styles/common.scss'
import { showToast } from 'vant'

window.showToast = showToast

const { skin, locale } = initTheme()
initRem()

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)
app.use(i18n)

if (locale) {
  i18n.global.locale.value = locale
}

app.config.globalProperties.$asset = assetUrl
app.config.globalProperties.$skin = skin
app.config.globalProperties.$money = formatMoney
app.config.globalProperties.$i18n = i18n

router.onError((error) => {
  console.error('[router error]', error)
})

router.isReady().then(async () => {
  if (localStorage.getItem('token')) {
    await useAppStore().loadPlayerInfo()
  }
  app.mount('#app')
})
