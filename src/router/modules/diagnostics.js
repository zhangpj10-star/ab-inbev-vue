/**
 * 排障路由（顶层，不鉴权）。
 *
 * `/client-ip` 用 `meta.authFree` 标记免登录、请求带 hideErrorToast（见
 * api/diagnostics.js）：带着过期 token 打开它不能触发 401 —— 要查的恰恰是
 * 被限流挡在登录外的人。路由守卫里对它的处理见 router/index.js。
 */
export default [
  {
    path: '/client-ip',
    name: 'ClientIp',
    component: () => import('@/view/diagnostics/ClientIp.vue'),
    meta: { authFree: true },
  },
]
