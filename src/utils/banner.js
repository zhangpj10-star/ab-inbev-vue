/**
 * 轮播图取值。
 *
 * 这个模块刻意不 import 任何东西：规则要能被 `node --test` 直接跑，不必为一段
 * 纯判断引入整套前端测试工具链。同 theme/siteConfigRules.js。
 */

/**
 * 从 queryBannerInfo 的返回里取要显示的那张轮播图。
 *
 * 接口回的是 `{ bannerList: [{ bannerName, bannerImage, skipContent }] }` ——
 * 一个**列表**。三个皮肤以前都读 `data.bannerImage`，那个键根本不存在，于是
 * 轮播图永远是空：默认皮肤 `v-if` 不成立、整个 `<img>` 都不渲染（DOM 里只剩
 * 一个 `<!---->`），另外两个皮肤有兜底图，一直显示的是包里那张默认图 ——
 * 看起来「正常」，所以这个 bug 一直没被发现。
 *
 * 后端按 id 排序，取第一条。
 */
export const pickBannerImage = (data) => {
  const list = Array.isArray(data?.bannerList) ? data.bannerList : []
  const first = list.find((item) => item && String(item.bannerImage || '').trim())
  return first ? String(first.bannerImage).trim() : ''
}
