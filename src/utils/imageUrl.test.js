import assert from 'node:assert/strict'
import test from 'node:test'

import {
  assetBase,
  resolveBannerImage,
  resolveCustomerServiceIcon,
  resolveProductImage,
  resolveUploadUrl,
  setAssetBase,
} from './imageUrl.js'

const BASE = '/uploads'

test('相对路径拼上基址', () => {
  assert.equal(resolveUploadUrl('site/logo.png', BASE), '/uploads/site/logo.png')
  assert.equal(resolveUploadUrl('/site/logo.png', BASE), '/uploads/site/logo.png')
})

test('已带上传目录前缀的路径不再重复拼接', () => {
  assert.equal(resolveUploadUrl('uploads/site/logo.png', BASE), '/uploads/site/logo.png')
  assert.equal(resolveUploadUrl('/uploads/site/logo.png', BASE), '/uploads/site/logo.png')
  assert.equal(resolveUploadUrl('/uploads', BASE), '/uploads')
})

test('绝对地址原样返回', () => {
  const url = 'https://cdn.example.com/uploads/site/logo.png'
  assert.equal(resolveUploadUrl(url, BASE), url)
})

test('空值返回空串', () => {
  assert.equal(resolveUploadUrl('', BASE), '')
  assert.equal(resolveUploadUrl(null, BASE), '')
})

// 后台上传的产品图一直显示不出来：接口把 productImage 返回了
// （"/uploads/admin/1788774495432_72dbf5bba055aa49.jpg"），而前端只取文件名
// 再去打包资源里找 —— 那个文件不在 src/assets 里，于是 img 的 src 是空串，
// 看起来就像接口没返回图片字段。

test('后台上传的图去服务器取，不去打包资源里找', () => {
  assert.equal(
    resolveProductImage('/uploads/admin/1788774495432_72dbf5bba055aa49.jpg', BASE),
    '/uploads/admin/1788774495432_72dbf5bba055aa49.jpg',
  )
})

test('配了对象存储时是绝对地址，原样返回', () => {
  const url = 'https://cdn.example.com/admin/x.jpg'
  assert.equal(resolveProductImage(url, BASE), url)
})

// 早期的产品图是随包发的，库里存的是裸文件名。这条路不能一起改掉，
// 否则老数据会去 /uploads/1.png 找一个不存在的文件。
test('裸文件名仍走打包资源', () => {
  assert.equal(resolveProductImage('1.png', BASE), 'img/product/1.png')
})

test('产品图空值不产出半截地址', () => {
  assert.equal(resolveProductImage('', BASE), '')
  assert.equal(resolveProductImage(null, BASE), '')
})

// 多站共用一个 R2 桶时，各站要用自己的域名取同一份对象。基址推错或没推，
// 表现是图片指向别的站的域名——图能打开，所以不会有人报障，直到那个域名被封。
test('设置了站点资源基址后，路径按它拼', () => {
  setAssetBase('https://cdn.a.com')
  assert.equal(resolveUploadUrl('admin/x.png'), 'https://cdn.a.com/admin/x.png')
  assert.equal(resolveUploadUrl('/admin/x.png'), 'https://cdn.a.com/admin/x.png')
  // 绝对地址仍然原样返回：历史数据和外链都可能是完整地址。
  assert.equal(resolveUploadUrl('https://old.example.com/a.png'), 'https://old.example.com/a.png')
  setAssetBase('')
})

test('空值不覆盖已有基址', () => {
  setAssetBase('https://cdn.a.com')
  // 一次失败的取数不该把已经生效的基址清掉——那会让整站图片退回 /uploads。
  setAssetBase('')
  setAssetBase(null)
  setAssetBase('   ')
  assert.equal(assetBase(), 'https://cdn.a.com')
})

test('尾斜杠会被剥掉，不会拼出双斜杠', () => {
  setAssetBase('https://cdn.a.com/')
  assert.equal(resolveUploadUrl('admin/x.png'), 'https://cdn.a.com/admin/x.png')
})

// 后台传的图存的是对象 key（images/<站点前缀>/media/x.jpg），不是可访问的地址。
// 直接给 img 当 src，浏览器按页面自己的域名解析，必然 404——而接口明明返回了地址，
// 看起来像「数据有、图不显示」，最难联想到是没拼域名。
test('轮播图的对象 key 会拼上站点资源域名', () => {
  setAssetBase('https://cdn.a.com')
  assert.equal(
    resolveBannerImage('images/b742ebd2b81b/media/1788_x.jpg'),
    'https://cdn.a.com/images/b742ebd2b81b/media/1788_x.jpg',
  )
  setAssetBase('')
})

test('轮播图三种来源分开处理', () => {
  setAssetBase('https://cdn.a.com')
  // 绝对地址原样用：历史数据和富文本里插的图。
  assert.equal(resolveBannerImage('https://old.com/a.jpg'), 'https://old.com/a.jpg')
  // 裸文件名是随包发的图，交给 assetUrl 去打包资源里找——不能拼成 CDN 地址，
  // 那个文件根本不在桶里。
  assert.equal(resolveBannerImage('ba.jpg'), 'img/common/ba.jpg')
  assert.equal(resolveBannerImage(''), '')
  assert.equal(resolveBannerImage(null), '')
  setAssetBase('')
})

// 「已带基址前缀就不重复拼」这条只对同源基址成立。
//
// 对绝对地址误用会出事：存储配置的 path_prefix 是 images，资源域名若配成
// https://cdn/images，这条会把 CDN 地址退化成同源路径 /images/...，
// 请求打回页面自己身上 404——而域名和路径看起来都对。
test('绝对基址不做前缀去重，同源基址才做', () => {
  const key = 'images/b742/admin/x.jpg'
  assert.equal(
    resolveUploadUrl(key, 'https://cdn.a.com/images'),
    'https://cdn.a.com/images/images/b742/admin/x.jpg',
  )
  assert.equal(
    resolveUploadUrl(key, 'https://cdn.a.com'),
    'https://cdn.a.com/images/b742/admin/x.jpg',
  )
  // 同源基址仍然去重，否则会拼出 /uploads/uploads/...
  assert.equal(resolveUploadUrl('uploads/x.png', '/uploads'), '/uploads/x.png')
  assert.equal(resolveUploadUrl('/uploads/x.png', '/uploads'), '/uploads/x.png')
})

// 客服图标以前有两份解析：首页弹窗一份、客服页（product/cs.vue）一份，
// 而只有首页那份改成了拼资源域名 —— 客服页原样返回对象 key，
// `<img src="images/41e3.../media/xxx.jpg">` 相对当前路径解析，必然 404。

test('客服图标拼上资源域名', () => {
  assert.equal(
    resolveCustomerServiceIcon('images/41e34414f1c1/media/1788870635221_751b9a.jpg', BASE),
    '/uploads/images/41e34414f1c1/media/1788870635221_751b9a.jpg',
  )
})

test('客服图标已是绝对地址就原样返回', () => {
  const url = 'https://cdn.example.com/images/x/media/a.jpg'
  assert.equal(resolveCustomerServiceIcon(url), url)
})

// 只有域名没有路径的绝对地址当成没配：那种值渲染出来是个破图，
// 不如返回空串让调用方回落到内置图标。
test('只有域名没有路径的当成没配', () => {
  assert.equal(resolveCustomerServiceIcon('https://cdn.example.com/'), '')
  assert.equal(resolveCustomerServiceIcon('https://cdn.example.com'), '')
  assert.equal(resolveCustomerServiceIcon(''), '')
  assert.equal(resolveCustomerServiceIcon(null), '')
})
