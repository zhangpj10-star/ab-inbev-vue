import AppTabBar from '@/components/tabbar/AppTabBar.vue'

/**
 * 布局注册表：只描述结构组件，不放颜色和租户配置。
 *
 * skinSix（abinbev / philipsbd / rolex / starbucksci）：
 * - `tabBar: AppTabBar` —— 胶囊底部导航（规划书 §3.5）；
 * - `pages` —— 页面映射，key 与路由一一对应。路由在 `router/modules/*.js`
 *   里已经静态注册（不经过这一层解析），这里的注册保留作为「将来新增
 *   皮肤/布局」的接入位；取懒加载函数而不是直接 import 组件，是为了让
 *   消费 `@/theme` 的模块（bootstrap、utils/tenant）不被迫把整张页面图
 *   拉进求值链。
 *
 * 页面装配故意不走 java01-vue 的 skinPages 动态解析层：本项目一份构建只发
 * 一个皮肤，多一层解析只带来复杂度（规划书 §2.1）。
 */
export const DEFAULT_LAYOUT = 'skinSix'

export const layouts = {
  skinSix: {
    tabBar: AppTabBar,
    tabBarVariant: 'skinSix',
    pages: {
      home: () => import('@/view/home/index.vue'),
      product: () => import('@/view/products/index.vue'),
      productDetail: () => import('@/view/products/detail.vue'),
      myProduct: () => import('@/view/myProduct/index.vue'),
      myteam: () => import('@/view/myteam/index.vue'),
      mine: () => import('@/view/profile/index.vue'),
    },
  },
}

export function getLayoutById(layoutId) {
  return layouts[layoutId] || layouts[DEFAULT_LAYOUT]
}
