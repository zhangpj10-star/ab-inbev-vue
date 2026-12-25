import useClipboard from 'vue-clipboard3'
import { showToast } from 'vant'
import router from '@/router'
import DOMPurify from 'dompurify'
import { resolveSkinLocale } from '@/theme/locale'

const { toClipboard } = useClipboard()
let domPurifyConfigured = false

/**
 * 复制文本到剪贴板并弹提示。
 *
 * @param {string} val 要复制的文本；空值直接忽略（不弹「已复制」的假提示）
 * @param {string} [successText] 复制成功的提示文案
 * @param {object} [toastOptions] 追加给 showToast 的选项
 * @returns {Promise<void>}
 */
export const copyText = async (val, successText, toastOptions = {}) => {
  if (!val) return
  try {
    await toClipboard(String(val))
    showToast({ message: successText || 'Copied', ...toastOptions })
  } catch (e) {
    // 剪贴板权限被拒（非 https / 无手势）时静默失败，不影响页面。
    console.error(e)
  }
}

export const getLanguage = () => {
  return resolveSkinLocale()
}

export const getLanguageToNum = () => {
  const lang = getLanguage()
  const langMap = { en: 0, fr: 1, pt: 2, es: 3 }
  return langMap[lang] ?? 0
}

/** 页面禁止写死 /webView 之外的跳转路径 */
export const enterWebview = (url, title = 'WebView') => {
  if (!url) return
  const joinUrl = url.indexOf('?') > -1 ? url + '&_=' + Date.now() : url + '?_=' + Date.now()
  router.push({
    path: '/webView',
    query: {
      url: encodeURIComponent(joinUrl),
      title: encodeURIComponent(title || ''),
    },
  })
}

export const isMobile = () => {
  const ua = navigator.userAgent || navigator.vendor || window.opera || ''
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile/i.test(ua)
}

/**
 * 富文本的安全渲染白名单。
 *
 * 规则说明、公告、关于我们这些内容是后台运营写的富文本，到页面走 `v-html`，
 * **每一处都必须先过这个函数**。允许的标签清单要跟后台编辑器（Quill）的输出
 * 对得上（h1–h3、s、blockquote、ul/ol、img…），漏一个的表现不是报错，是
 * KEEP_CONTENT 把标签剥掉只留文字 —— 运营看到的是「排版存进去了、线上全没了」。
 *
 * FORBID_ATTR: ['style'] 保持不动：后台的工具栏因此也没有调色板，两边一致。
 *
 * @param {string} html 远端富文本
 * @param {object} [options] 覆盖默认白名单（谨慎使用）
 * @returns {string} 可安全 v-html 的字符串
 */
export const sanitizeHtml = (html, options) => {
  const input = html == null ? '' : String(html)
  if (!DOMPurify || typeof DOMPurify.sanitize !== 'function') return ''
  if (!domPurifyConfigured && typeof DOMPurify.addHook === 'function') {
    domPurifyConfigured = true
    DOMPurify.addHook('uponSanitizeAttribute', (node, data) => {
      const name = String(data?.attrName || '').toLowerCase()
      if (name.startsWith('on')) {
        data.keepAttr = false
      }
      if (name === 'href' || name === 'src' || name === 'xlink:href') {
        const value = String(data?.attrValue || '')
        if (
          /^\s*javascript:/i.test(value) ||
          /^\s*data:/i.test(value) ||
          /^\s*vbscript:/i.test(value)
        ) {
          data.keepAttr = false
        }
      }
    })
  }

  const baseOptions = {
    ALLOWED_TAGS: [
      'a',
      'b',
      'blockquote',
      'br',
      'div',
      'em',
      'h1',
      'h2',
      'h3',
      'i',
      'img',
      'li',
      'ol',
      'p',
      's',
      'span',
      'strike',
      'strong',
      'u',
      'ul',
    ],
    ALLOWED_ATTR: ['class', 'href', 'target', 'rel', 'title', 'src', 'alt'],
    ALLOW_DATA_ATTR: false,
    KEEP_CONTENT: true,
    FORBID_TAGS: [
      'script',
      'style',
      'iframe',
      'object',
      'embed',
      'link',
      'meta',
      'svg',
      'math',
      'form',
      'input',
      'button',
      'textarea',
      'select',
      'option',
    ],
    FORBID_ATTR: ['style'],
    ALLOWED_URI_REGEXP: /^(?:(?:https?|mailto|tel):|[#/]|\.{1,2}\/)/i,
  }

  return DOMPurify.sanitize(input, { ...baseOptions, ...(options || {}) })
}
