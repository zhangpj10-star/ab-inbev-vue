import assert from 'node:assert/strict'
import test from 'node:test'

import { pickBannerImage } from './banner.js'

// queryBannerInfo 回的是 { bannerList: [...] }，一个列表。三个皮肤以前都读
// data.bannerImage —— 那个键根本不存在，于是轮播图永远是空：默认皮肤 v-if
// 不成立、整个 <img> 都不渲染（DOM 里只剩一个 <!---->），另外两个皮肤有兜底图，
// 一直显示的是包里那张默认图，看起来「正常」，所以一直没被发现。

test('从 bannerList 里取第一张', () => {
  const data = {
    bannerList: [
      { bannerName: 'Welcome', bannerImage: 'images/b742/admin/a.jpg', skipContent: '' },
      { bannerName: 'Second', bannerImage: 'images/b742/admin/b.jpg', skipContent: '' },
    ],
  }
  assert.equal(pickBannerImage(data), 'images/b742/admin/a.jpg')
})

// 顶层的 bannerImage 是那个不存在的键。真拿到这种形状也不该认，
// 免得哪天接口变了又悄悄读回一个空值。
test('不认顶层的 bannerImage', () => {
  assert.equal(pickBannerImage({ bannerImage: 'a.jpg' }), '')
})

test('跳过空图，取第一张有图的', () => {
  const data = {
    bannerList: [{ bannerImage: '' }, { bannerImage: '  ' }, { bannerImage: 'c.jpg' }],
  }
  assert.equal(pickBannerImage(data), 'c.jpg')
})

test('没有轮播图时返回空串，由模板决定不渲染还是用兜底图', () => {
  assert.equal(pickBannerImage(null), '')
  assert.equal(pickBannerImage({}), '')
  assert.equal(pickBannerImage({ bannerList: [] }), '')
  assert.equal(pickBannerImage({ bannerList: [{ bannerImage: '' }] }), '')
})
