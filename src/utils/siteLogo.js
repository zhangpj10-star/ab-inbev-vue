import { resolveSiteLogo } from '@/theme'

import { assetUrl } from './asset.js'

/**
 * 本站的 logo 地址：站点配了用站点的，没配回落到皮肤自带的品牌标记 `logo.png`。
 *
 * 抽出来是因为这条规则要在多个地方用（登录/注册 hero、我的、团队、About 卡徽章），
 * 一处一处写就会漏。
 *
 * 放在 utils 而不是 theme 里是为了避开环：`utils/asset` 已经 import 了主题，
 * 反过来在 theme 里 import assetUrl 会成环。
 */
export function siteLogoSrc() {
  // 品牌标记（当前皮肤）：AB InBev / Philips / Rolex / Starbucks 由各自品牌字标生成；
  // favicon 是同一份（public/skin/{skin}/logo.png）。
  return resolveSiteLogo(assetUrl('logo.png'))
}
