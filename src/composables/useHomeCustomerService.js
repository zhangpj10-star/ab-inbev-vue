import { ref } from 'vue'
import { getApiData, getHomePageCustomerService } from '@/api/product.js'
import { mapCustomerServiceList } from '@/utils/customerService'

/**
 * 首页公告弹窗里的客服入口（业务块，规划书 §9-E1）。
 *
 * 逻辑收在这里一处、标记走 `HomeCustomerServiceList` 组件：这块以前在
 * java01-vue 只写在默认布局的产品页里，两个皮肤各自复制产品页时都漏掉了它
 * ——那两个皮肤的弹窗照常弹，里面一个客服都没有，而接口一直在正常返回。
 *
 * 映射/过滤与客服页（`useCustomerService`）共用 `utils/customerService`
 * 里的纯函数；首页接口沿用 java01-vue 行为**不排序**（后台返回什么顺序就是
 * 什么顺序），排序只在客服页做。
 *
 * @returns {{homePageCustomerServiceList: import('vue').Ref<Array>,
 *   loadHomePageCustomerService: () => Promise<void>, openCustomerServiceLink: (url: string) => void}}
 */
export function useHomeCustomerService() {
  const homePageCustomerServiceList = ref([])

  const loadHomePageCustomerService = async () => {
    try {
      const res = await getHomePageCustomerService()
      const data = getApiData(res)
      homePageCustomerServiceList.value = mapCustomerServiceList(Array.isArray(data) ? data : [])
    } catch (error) {
      // 弹窗里的客服块取不到就整块不渲染，不能因此挡住公告本身。
      homePageCustomerServiceList.value = []
      console.error('[getHomePageCustomerService]', error)
    }
  }

  const openCustomerServiceLink = (url) => {
    if (url) window.open(url, '_blank')
  }

  return {
    homePageCustomerServiceList,
    loadHomePageCustomerService,
    openCustomerServiceLink,
  }
}
