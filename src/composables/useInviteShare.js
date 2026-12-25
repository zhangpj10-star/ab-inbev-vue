import { computed, ref, unref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { showToast } from 'vant'
import { buildPromoEntryPath, isPromoTag, nextTag } from '@/utils/encryptedEntry'
import { createPromoShortLink, getApiData } from '@/api/myteam'
import { clearPromoLink, readPromoLink, writePromoLink } from '@/utils/promoLink'
import { shortLinkEnabled } from '@/theme/siteConfig'

/**
 * 团队页推广链接（`/e/<payload>` 加密入口）。
 *
 * 链接形如 `https://site/e/<payload>`，payload 解密后是
 * `/c/{邀请码}/reg?t={2位随机字母或数字}`。刷新按钮换一个新的 t，就会得到一条全新的
 * `/e/` 链接；复制/分享都读同一个 `inviteLink`。
 *
 * `t` 优先沿用当前页面 URL 里的 t（例如从推广链接进入团队页），没有就现场生成。
 * 为某个邀请码生成过一次后，t 与短链地址一起存进 localStorage：之后重新打开
 * 团队页沿用同一份快照，只有点刷新按钮才换新链接。短链服务按 target 复用，
 * 前端每次换 t 会让它每次新建一条；本地留一份也省掉重复的外部请求和限流。
 *
 * 站点启用推广短链（site.short_link_enabled，00076）时，把这条长链交给服务端
 * 换成短链再展示/复制；服务端没配好、短链服务不可用或请求失败时静默回落到长链。
 * 短链只是展示形态，推广入口本身不能因为外部服务而消失。
 *
 * 页面展示用 `inviteLinkDisplay`：完整链接很长，窄屏会被 CSS 截断成只剩
 * `origin/e/` + 几个字符，刷新前后看起来完全一样；展示值去掉 origin，保留
 * `/e/` 路径头部 14 字符和末尾 8 字符，中间用 `…` 省略，刷新后两端都会变化。
 * 复制/分享仍用完整链接（短链可用时就是短链）。
 *
 * @param {import('vue').Ref<string>|import('vue').ComputedRef<string>} codeRef 邀请码（响应式）
 * @param {string} [refreshMessage=''] 刷新成功后的 toast 文案；空串不提示
 * @returns {{ inviteLink: import('vue').ComputedRef<string>, inviteLinkDisplay: import('vue').ComputedRef<string>, refreshInviteLink: () => void }} 完整链接、展示用短链与刷新方法
 */
export function useInviteShare(codeRef, refreshMessage = '') {
  const route = useRoute()
  const initialT = String(route.query.t ?? '')
  const t = ref(isPromoTag(initialT) ? initialT : nextTag())
  const storage = promoLinkStorage()

  const invitePath = computed(() => {
    const code = unref(codeRef)
    return code ? buildPromoEntryPath(code, t.value) : ''
  })

  const longLink = computed(() =>
    invitePath.value ? `${window.location.origin}${invitePath.value}` : '',
  )

  // 短链由服务端生成，可能比长链晚到；复制/展示都优先用它。
  const shortLink = ref('')
  // 每次换链接递增：前一次请求晚回来时不能覆盖新链接。
  let requestSeq = 0

  const inviteLink = computed(() => shortLink.value || longLink.value)

  /**
   * 请求当前邀请码的短链，成功后连同 t 一起缓存。
   *
   * @param {string} code 邀请码
   * @param {string} tag 当前 t
   * @param {string} longUrl 长链
   * @returns {Promise<void>}
   */
  const syncShortLink = async (code, tag, longUrl) => {
    const seq = ++requestSeq
    if (!longUrl || !shortLinkEnabled()) {
      shortLink.value = ''
      return
    }
    try {
      const data = getApiData(await createPromoShortLink(longUrl))
      if (seq !== requestSeq) return
      const url = typeof data?.url === 'string' ? data.url.trim() : ''
      if (data?.enabled === true && /^https?:\/\//i.test(url)) {
        shortLink.value = url
        writePromoLink(storage, code, tag, url)
        return
      }
      shortLink.value = ''
    } catch {
      // 短链服务失败不打扰会员：继续用长链。
      if (seq === requestSeq) shortLink.value = ''
    }
  }

  // 邀请码是异步加载的：拿到真实码时恢复该会员上次的链接快照。
  // t 之后只由刷新按钮改变 —— 页面重开、切 tab、重新加载都不能换一条。
  watch(
    () => unref(codeRef),
    (code) => {
      if (!code) return
      // 换邀请码时作废旧请求，别让上一个人的短链晚回来盖住这一条。
      requestSeq += 1

      const saved = readPromoLink(storage, code)
      if (saved) t.value = saved.t
      if (saved?.url && shortLinkEnabled()) {
        shortLink.value = saved.url
        return
      }

      shortLink.value = ''
      // 没有短链可复用时也先把 t 固定下来：即使这次请求失败，下次打开
      // 仍是同一条长链，不会因为重新生成 t 而看起来换了链接。
      if (!saved) writePromoLink(storage, code, t.value)
      void syncShortLink(code, t.value, longLink.value)
    },
    { immediate: true },
  )

  /**
   * 展示用的短链接：只保留路径，前段 + 末尾。
   *
   * 完整链接现在约 32 字符（推广）/ 56–76 字符（页面）；窄皮肤仍会把末尾裁掉，
   * 这里去掉 origin 并压缩到 9 + … + 8，保证刷新后头尾都可见。
   * 复制/分享仍使用完整 `inviteLink`。
   */
  const inviteLinkDisplay = computed(() => {
    const link = inviteLink.value
    if (!link) return ''
    const path = link.replace(/^https?:\/\/[^/]+/, '')
    if (path.length <= 20) return path
    return `${path.slice(0, 9)}…${path.slice(-8)}`
  })

  /** 生成新的 t/短链并清掉旧快照；这是唯一允许换推广链接的入口。 */
  const refreshInviteLink = () => {
    const code = unref(codeRef)
    clearPromoLink(storage, code)
    shortLink.value = ''
    const next = nextTag(t.value)
    t.value = next
    if (code) {
      // 请求还没回来时刷新页面也不能退回上一条短链，所以先落 t。
      writePromoLink(storage, code, next)
      void syncShortLink(code, next, longLink.value)
    }
    if (refreshMessage) showToast(refreshMessage)
  }

  return { inviteLink, inviteLinkDisplay, refreshInviteLink }
}

/**
 * localStorage 在无痕模式或配额满时会抛异常；拿不到就退化成仅本页稳定。
 *
 * @returns {Storage|null} 可用的 localStorage
 */
function promoLinkStorage() {
  try {
    return window.localStorage
  } catch {
    return null
  }
}
