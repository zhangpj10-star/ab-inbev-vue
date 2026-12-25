// Entry point.
//
// The site's skin decides the palette, layout, locale and tenant config, and
// those are read at module-evaluation time by the theme and router. The same
// request also brings the site's currency, dial code, timezone and logo. ES imports
// are hoisted, so the skin must be settled *before* those modules load — hence
// the dynamic import of ./bootstrap.js rather than a static one.
import { syncSiteConfig } from '@/theme/siteSkin'
import { applyAssetBase } from '@/theme/siteConfig'

await syncSiteConfig()
// 资源基址要在任何组件渲染之前就位：图片地址是渲染时拼的。
applyAssetBase()
await import('./bootstrap.js')
