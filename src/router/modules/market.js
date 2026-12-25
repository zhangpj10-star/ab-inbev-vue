import Products from '@/view/products/index.vue'
import ProductDetail from '@/view/products/detail.vue'
import MyProducts from '@/view/myProduct/index.vue'

/**
 * 产品线路由（规划书 §4.2）。
 *
 * - `/products`：Plans tab，产品列表 1 分钟缓存 + keep-alive，切回零请求（静态
 *   内容；「My plans」数字由 useRevisitRefresh 单独刷）；
 * - `/products/:id`：详情从产品列表数据内查找（无详情接口），**不做 keep-alive**
 *   ——每次进入要按 id 重新取（§9-H3）；
 * - `/my-products`：参考站 My plans，独立二级页；购买后必须看到新订单 →
 *   每次 mount 重新拉，不做 keep-alive。
 */
export default [
  {
    path: '/products',
    name: 'Products',
    component: Products,
    meta: { showTabBar: true, keepAlive: true },
  },
  {
    path: '/products/:id',
    name: 'ProductDetail',
    component: ProductDetail,
  },
  {
    path: '/my-products',
    name: 'MyProducts',
    component: MyProducts,
    // The reference site keeps the bottom bar on My Products; the page fetches
    // fresh holdings on every mount, so it is not keep-alive.
    meta: { showTabBar: true },
  },
]
