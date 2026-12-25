import { ref } from 'vue'
import { getApiData, getCustomerServiceList } from '@/api/product.js'
import { mapCustomerServiceList } from '@/utils/customerService'
import { useRevisitRefresh } from '@/composables/useRevisitRefresh'

/**
 * 客服页的渠道列表（规划书 §4.4.21）。
 *
 * `getCustomerServiceList` 是站点级内容接口、自带 1 分钟缓存（§9-A2），
 * 所以页面不需要再挂自己的缓存层：`onMounted` 取一次即可；
 * `/concierge` 是二级页、不做 keep-alive，每次进入重新 mount 时会命中
 * 接口缓存（一分钟内 0 请求）。
 *
 * `loaded` 用来区分「还没取到」与「后台确实没配渠道」：
 * 两者都渲染空态的话，页面加载瞬间会闪一下「没有客服渠道」的假空态。
 *
 * @returns {{customerServiceList: import('vue').Ref<Array>, loaded: import('vue').Ref<boolean>,
 *   loadCustomerService: () => Promise<void>, openCustomerServiceLink: (url: string) => void}}
 */
export function useCustomerService() {
  const customerServiceList = ref([])
  const loaded = ref(false)

  const loadCustomerService = async () => {
    try {
      const res = await getCustomerServiceList()
      const data = getApiData(res)
      // 排序：人工（isAgent）优先 + sort 升序；缺名缺链接的行在映射里已被丢掉。
      customerServiceList.value = mapCustomerServiceList(Array.isArray(data) ? data : [], {
        sort: true,
      })
    } catch (error) {
      // 取不到按「没有渠道」展示空态 + 找回密码引导；拦截器已提示业务错误码。
      customerServiceList.value = []
      console.error('[getCustomerServiceList]', error)
    } finally {
      loaded.value = true
    }
  }

  /** 链接是后台运营配的，只负责打开；配错的表现是打不开（与 java01-vue 同取向）。 */
  const openCustomerServiceLink = (url) => {
    if (url) window.open(url, '_blank')
  }

  // 页面不做 keep-alive，这个 hook 在二级页里是安全的空操作；
  // 保留它是为了让以后把客服页挪成 tab 页时不必记得回来补。
  useRevisitRefresh(() => {
    void loadCustomerService()
  })

  return {
    customerServiceList,
    loaded,
    loadCustomerService,
    openCustomerServiceLink,
  }
}
