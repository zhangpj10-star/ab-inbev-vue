import Home from '@/view/home/index.vue'

/**
 * 首页（Today tab，规划书 §4.2）。
 *
 * tab 页标记：`showTabBar` 显示底部胶囊导航、`keepAlive` 切回不重新 mount
 * （切回来要新的数据由页面自己 useRevisitRefresh，见 §9-A5）。
 *
 * 页面组件直接静态 import（规划书 §2.1：「只有一个布局时不再引入 skinPages
 * 动态解析层」）——注意页面在求值期不得读 utils/axios 的导出，避免 import 环
 * TDZ（§9-B1）。
 */
export default [
  {
    path: '/home',
    name: 'Home',
    component: Home,
    meta: { showTabBar: true, keepAlive: true },
  },
]
