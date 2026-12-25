/**
 * 认证线路由（顶层路由，不在 Layout 下）。
 *
 * `/login` `/reg` `/forgot-password` 是顶层路由是登出机制的前提：登出时
 * Layout 连同 `<keep-alive>` 一起卸载，所有缓存实例被销毁，换号登录拿到的是
 * 全新挂载的页面而不是上一个账号的。**别把它们挪成 Layout 的子路由。**
 */
export default [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/view/auth/AuthView.vue'),
    // authMode 让 AuthView 区分登录/注册：克隆出来的 /c/:code/login 没有
    // name，只按 route.name 判断会把注册页渲染成登录页。
    meta: { authFree: true, authMode: 'login' },
  },
  {
    // 与 java01-vue 的 /reg 保持一致：邀请码既可以走路径 `/c/<code>/reg`，
    // 老链接 `?c=` 也继续可用。
    path: '/reg',
    name: 'Register',
    component: () => import('@/view/auth/AuthView.vue'),
    meta: { authFree: true, authMode: 'register' },
  },
  {
    // 后端无重置密码接口 → 静态引导页（联系客服），零接口。
    path: '/forgot-password',
    name: 'ForgotPassword',
    component: () => import('@/view/auth/ForgotPassword.vue'),
    meta: { authFree: true },
  },
]
