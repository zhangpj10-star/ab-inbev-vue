import { ref } from 'vue'
import { getApiData, queryRuleDescription } from '@/api/product.js'
import { RULE_RECHARGE } from '@/constants/ruleClassify'
import { sanitizeHtml } from '@/utils/utils.js'

/**
 * 首页公告弹窗（规划书 §4.3 / §4.4.4）。
 *
 * 内容 = `queryRuleDescription(classify=1)`，与「平台规则」页共用同一份
 * 1 分钟缓存；**v-html 之前必须过 `sanitizeHtml()`**（后台运营写的富文本）。
 *
 * @returns {{showOverlay: import('vue').Ref<boolean>, noticeHtml: import('vue').Ref<string>,
 *   closeNotice: () => void, loadNotice: () => Promise<void>, reopenNotice: () => void}}
 */
export function useProductNotice() {
  const showOverlay = ref(false)
  const noticeHtml = ref('')

  const closeNotice = () => {
    showOverlay.value = false
  }

  /**
   * 切回首页时再弹一次公告。
   *
   * **不重新取内容** —— 规则说明是后台配一次就不动的，只把弹窗重新打开，
   * 为的是和加 keep-alive 之前保持一致：那时每次切回首页都会重新 mount、
   * 于是重新弹一次。要改成「一次会话只弹一次」的话，把首页里
   * `useRevisitRefresh` 回包里对 reopenNotice 的调用去掉就行，别在这里动。
   */
  const reopenNotice = () => {
    if (noticeHtml.value) showOverlay.value = true
  }

  const loadNotice = async () => {
    try {
      const res = await queryRuleDescription(RULE_RECHARGE)
      const data = getApiData(res)
      if (data?.content) noticeHtml.value = sanitizeHtml(data.content)
      if (noticeHtml.value) showOverlay.value = true
    } catch {
      // 网络异常：公告是增强内容，取不到就不弹（拦截器已提示业务错误码）。
    }
  }

  return {
    showOverlay,
    noticeHtml,
    closeNotice,
    loadNotice,
    reopenNotice,
  }
}
