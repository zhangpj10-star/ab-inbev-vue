import { onActivated } from 'vue'

/**
 * 页面被切回来时要重新做的事（配合 keep-alive）。
 *
 * 底部五个 tab 被 keep-alive 缓存着（`layouts/Layout.vue` 按路由的
 * `meta.keepAlive` 决定），切走再切回来**不会**重新 mount，`onMounted` 里的
 * 请求因此只在第一次进入时跑一次 —— 这正是想要的：产品列表、规则说明这些
 * 后台配一次就不动的内容没必要每次切回来重拉一遍。
 *
 * 但有些东西切回来必须是新的（我的产品、团队数字、引导任务），交给这个钩子。
 *
 * **首次挂载不走这里**：Vue 对 keep-alive 包着的组件先触发 `onMounted`、再触发
 * `onActivated`，两边都挂上同一个 load 就是两次请求。首次交给 `onMounted`，
 * 这里只管「回来」。
 *
 * 页面没有被 keep-alive 包住时 `onActivated` 根本不触发，页面退回「每次都重新
 * mount」，行为仍然正确 —— 所以给某个 tab 去掉 `meta.keepAlive` 不会让它变成
 * 「永远不刷新」。
 *
 * @param {() => void | Promise<void>} onRevisit 切回来时执行
 */
export function useRevisitRefresh(onRevisit) {
  let firstActivation = true
  onActivated(() => {
    if (firstActivation) {
      firstActivation = false
      return
    }
    void onRevisit()
  })
}
