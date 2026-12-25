import assert from 'node:assert/strict'
import test from 'node:test'
import { createMemoryHistory, createRouter } from 'vue-router'

import { DEFAULT_SITE_PREFIX, prefixRoutes } from './prefixRoutes.js'

// 路由克隆用假组件对象：不 import 真实 SFC，node --test 直接跑。
// 通用 fixture 取本项目口径（根 redirect 与 catch-all 都回 /home）。

const Page = { render: () => null }
const fnRedirect = () => '/login'

const baseRoutes = [
  {
    path: '/',
    component: Page,
    children: [
      { path: '', redirect: '/home' },
      { path: 'home', name: 'Home', component: Page, meta: { showTabBar: true } },
      { path: 'product', name: 'Product', component: Page },
      { path: '/absolute', name: 'Absolute', component: Page },
    ],
  },
  {
    path: '/login',
    name: 'Login',
    component: Page,
    meta: { authFree: true },
  },
  {
    path: '/function-redirect',
    name: 'FunctionRedirect',
    component: Page,
    redirect: fnRedirect,
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/home',
  },
]

/**
 * 建一个同时挂老路由与克隆路由的测试 router。
 *
 * @returns {import('vue-router').Router} 测试用 router
 */
const createTestRouter = () =>
  createRouter({
    history: createMemoryHistory(),
    routes: [...baseRoutes, ...prefixRoutes(baseRoutes)],
  })

test('默认前缀是 /c/:code', () => {
  assert.equal(DEFAULT_SITE_PREFIX, '/c/:code')
})

test('老路径照常 resolve，原路由记录不被修改', () => {
  const router = createTestRouter()
  const resolved = router.resolve('/home')

  assert.equal(resolved.name, 'Home')
  assert.equal(resolved.meta.showTabBar, true)
  assert.equal(baseRoutes[0].path, '/')
  assert.equal(baseRoutes[0].children[1].name, 'Home')
  assert.equal(baseRoutes.at(-1).redirect, '/home')
})

test('新路径 resolve 到带 code 的克隆路由且没有 name', () => {
  const router = createTestRouter()
  const resolved = router.resolve('/c/ABC/home')

  assert.equal(resolved.params.code, 'ABC')
  assert.equal(resolved.name, undefined)
  assert.equal(resolved.path, '/c/ABC/home')
  assert.equal(resolved.meta.showTabBar, true)
})

test('邀请码大小写与编码原样进入 path', () => {
  const router = createTestRouter()

  assert.equal(router.resolve('/c/2DArM4/home').params.code, '2DArM4')
  assert.equal(router.resolve('/c/2DArM4/home').path, '/c/2DArM4/home')
})

test('顶层 / 与相对子路由、绝对子路由都正确加前缀', () => {
  const [layout] = prefixRoutes(baseRoutes)

  assert.equal(layout.path, '/c/:code')
  assert.equal(layout.children[0].path, '')
  assert.equal(layout.children[1].path, 'home')
  assert.equal(layout.children[2].path, 'product')
  assert.equal(layout.children[3].path, '/c/:code/absolute')
})

test('克隆后的 catch-all 导航到带前缀的首页', async () => {
  const router = createTestRouter()
  await router.push('/c/ABC/does/not/exist')

  assert.equal(router.currentRoute.value.path, '/c/ABC/home')
  assert.equal(router.currentRoute.value.params.code, 'ABC')
})

test('前缀首页 redirect 保留 code', async () => {
  const router = createTestRouter()
  await router.push('/c/ABC')

  assert.equal(router.currentRoute.value.path, '/c/ABC/home')
  assert.equal(router.currentRoute.value.params.code, 'ABC')
})

test('根 redirect 与布局同挂 / 时，/c/:code 落到 /c/:code/home', async () => {
  // 本项目的真实形状：`/` 上先一条 redirect、再一条 Layout，Layout 的
  // 子路由全是绝对路径（/home、/products…）。克隆后必须都带上前缀。
  const routes = [
    { path: '/', redirect: '/home' },
    {
      path: '/',
      component: Page,
      children: [
        { path: '/home', name: 'Home', component: Page, meta: { showTabBar: true } },
        { path: '/products', name: 'Products', component: Page },
      ],
    },
    { path: '/:pathMatch(.*)*', redirect: '/home' },
  ]
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [...routes, ...prefixRoutes(routes)],
  })

  await router.push('/c/ABC')
  assert.equal(router.currentRoute.value.path, '/c/ABC/home')
  assert.equal(router.resolve('/c/ABC/products').params.code, 'ABC')
})

test('老 catch-all 仍然跳到不带前缀的首页', async () => {
  const router = createTestRouter()
  await router.push('/does-not-exist')

  assert.equal(router.currentRoute.value.path, '/home')
})

test('字符串 redirect 包成函数并带上 code', () => {
  const cloned = prefixRoutes(baseRoutes)
  const catchAll = cloned.at(-1)

  assert.equal(typeof catchAll.redirect, 'function')
  assert.deepEqual(catchAll.redirect({ params: { code: '2DArM4' } }), {
    path: '/c/2DArM4/home',
  })
  assert.equal(catchAll.redirect({ params: {} }), '/home')
})

test('函数 redirect 不被二次包装', () => {
  const cloned = prefixRoutes(baseRoutes)
  const route = cloned.find((item) => item.path === '/c/:code/function-redirect')

  assert.equal(route.redirect, fnRedirect)
})

test('alias 绝对地址加前缀、相对地址保持原样', () => {
  const [cloned] = prefixRoutes([
    { path: '/alias-page', alias: ['/a', 'relative-a'], component: Page },
  ])

  assert.deepEqual(cloned.alias, ['/c/:code/a', 'relative-a'])
})
