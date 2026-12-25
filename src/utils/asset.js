// 从 skinContext（只读皮肤组合）取目录，而不是从 @/theme（index）：index 会连
// 布局注册表一起拉进来，而布局注册表会 import 各页面组件 —— 组件再回头 import
// 本模块就成了环。skinContext 只依赖 skins.js，环从这里断掉。
import { resolveSkin, getSkinConfig } from '@/theme/skinContext'

const skinAssets = import.meta.glob('/src/assets/skin/*/**/*.{png,jpg,jpeg,gif,svg,webp,ico}', {
  eager: true,
  import: 'default',
})

const fallbackAssets = import.meta.glob('/src/assets/img/**/*.{png,jpg,jpeg,gif,svg,webp,ico}', {
  eager: true,
  import: 'default',
})

const legacyAssets = import.meta.glob('/src/assets/**/*.{png,jpg,jpeg,gif,svg,webp,ico}', {
  eager: true,
  import: 'default',
})

/** 静态资源目录：assetDir > themeId > 皮肤 id */
export function resolveAssetDir(skin = resolveSkin()) {
  const config = getSkinConfig(skin)
  return config.assetDir || config.themeId || skin
}

/** 按当前皮肤加载静态资源，皮肤目录优先，否则回退 */
export function assetUrl(path) {
  const skin = resolveAssetDir()
  const raw = String(path || '')
  const p = raw.replace(/^\/+/, '')
  if (/^https?:\/\//i.test(p)) return p
  // 以 / 开头的是服务器上的文件（后台上传的图），不是随包发的静态资源。
  // 不放行的话它会被拿去查打包资源的清单，一定查不到，然后返回空串——
  // 表现是「接口有地址但图不显示」。
  if (raw.startsWith('/')) return raw
  const relativePath = p.replace(/^img\//, '')
  const directSkinKey = `/src/assets/skin/${skin}/${p}`
  const skinKey = `/src/assets/skin/${skin}/img/${relativePath}`
  const skinCommonKey = `/src/assets/skin/${skin}/img/common/${relativePath}`
  const fallbackKey = `/src/assets/${p}`
  const fallbackCommonKey = `/src/assets/img/common/${relativePath}`
  return (
    skinAssets[directSkinKey] ||
    skinAssets[skinKey] ||
    skinAssets[skinCommonKey] ||
    fallbackAssets[fallbackKey] ||
    fallbackAssets[fallbackCommonKey] ||
    legacyAssets[fallbackKey] ||
    legacyAssets[fallbackCommonKey] ||
    ''
  )
}
