/**
 * 上传文件的访问地址。
 *
 * 服务端把上传路径按相对形式存库（"site/logo.png"），基址在 IMAGE_BASE_URL；
 * 前端这边对应 VITE_IMAGE_BASE_URL。不能写死 /uploads——那等于假定图片和页面
 * 同源，服务端一旦把文件搬到 CDN 或独立静态站，所有历史路径就全指回页面自己
 * 身上，图裂了还看不出原因。
 *
 * 存库的写法两种都有（带不带前导斜杠），所以两种都要处理：只认其中一种，
 * 另一种会在搬家那天静默裂掉。
 */
// `import.meta.env?.` 而不是 `import.meta.env.`：这个模块要能在 `node --test` 下
// 直接 import（那里没有 Vite 注入的 env），否则纯函数也测不了。
const IMAGE_BASE = (import.meta.env?.VITE_IMAGE_BASE_URL || '/uploads').replace(/\/+$/, '')

/**
 * 站点自己的资源基址，启动时由 applyAssetBase 推进来。
 *
 * 用「推」而不是从这里去读站点配置：siteConfig 已经 import 了本模块，
 * 反过来再 import 会成环——ESM 能跑，但求值顺序上谁先谁后不确定，
 * 而这个值恰好要在模块求值期就位。
 *
 * 为什么必须按站点：多个站点可以共用一个 R2 桶，图片入库存的是对象 key，
 * 各站要用自己的域名去取。取不到就回落到 VITE_IMAGE_BASE_URL（默认 /uploads），
 * 那是还没启用对象存储的站点。
 */
let runtimeBase = ''

/** 设置本站的资源基址。空值不覆盖，免得一次失败的取数把已有的基址清掉。 */
export function setAssetBase(base) {
  const value = String(base ?? '')
    .trim()
    .replace(/\/+$/, '')
  if (value) runtimeBase = value
}

/** 当前生效的资源基址。 */
export function assetBase() {
  return runtimeBase || IMAGE_BASE
}

/**
 * 把上传路径解析成可访问 URL；已是绝对地址则原样返回。
 *
 * 服务端偶尔会把带基址前缀的路径原样存库（"/uploads/x.png" 或 "uploads/x.png"），
 * 此时再拼一次基址会得到 "/uploads/uploads/x.png"。识别出已带前缀时直接返回，
 * 不做二次拼接。
 *
 * @param {string} path 上传路径或绝对地址
 * @param {string} base 上传基址，默认取本站资源基址；测试时可注入
 * @returns {string} 可访问的图片 URL
 */
export function resolveUploadUrl(path, base = assetBase()) {
  if (!path) return ''
  if (/^https?:\/\//i.test(path)) return path
  const clean = String(path).replace(/^\/+/, '')
  // 「路径已经带着基址前缀」这条只对**同源基址**成立（`/uploads`）：那时
  // `/uploads/x.png` 和 `uploads/x.png` 都该原样用，再拼一次会得到
  // `/uploads/uploads/x.png`。
  //
  // 对绝对地址不能这么判：基址末段和对象 key 的第一段同名时会误伤——
  // 存储配置的 path_prefix 是 `images`，资源域名如果是 `https://cdn/images`，
  // 这条会把一个 CDN 地址退化成同源路径 `/images/...`，于是请求打回页面自己身上。
  const absoluteBase = /^https?:\/\//i.test(String(base))
  if (!absoluteBase) {
    const baseSegment = String(base).split('/').filter(Boolean).pop() || ''
    if (baseSegment && (clean === baseSegment || clean.startsWith(`${baseSegment}/`))) {
      return `/${clean}`
    }
  }
  return `${String(base).replace(/\/+$/, '')}/${clean}`
}

/**
 * 产品图的地址。
 *
 * 库里有两种写法，来源不同：
 *   - 后台上传的带目录（`/uploads/admin/xxx.jpg`，配了对象存储则是绝对地址），
 *     要去服务器取；
 *   - 早期的产品图是随包发的，存的是裸文件名（`1.png`），对应 `src/assets/img/product/`。
 *
 * 以前不分来源，一律 `split('/').pop()` 只取文件名再去打包资源里找 —— 运营在后台
 * 传的图**永远显示不出来**：那个文件名不在 src/assets 里，`assetUrl` 返回空串，
 * 于是 img 的 src 是空的。接口明明把 productImage 返回了，看起来却像没返回。
 */
export function resolveProductImage(imgurl, base = assetBase()) {
  if (!imgurl) return ''
  const value = String(imgurl)
  if (/^https?:\/\//i.test(value)) return value
  if (value.includes('/')) return resolveUploadUrl(value, base)
  return `img/product/${value}`
}

/**
 * 轮播图的地址。
 *
 * 和产品图同一个问题：后台传的图存的是对象 key（`images/<站点前缀>/media/x.jpg`），
 * 而模板一直是 `$asset(bannerImage)` —— assetUrl 只放行 `/` 开头的服务器路径，
 * 不带前导斜杠的 key 会被拿去查打包资源清单，查不到就返回空串。
 * 表现是**接口把地址返回了，图却不显示**，而且控制台里没有任何报错。
 *
 * 三种来源分开：
 *   - 绝对地址：历史数据和富文本里插的图，原样用；
 *   - 带 `/` 的：后台上传的，按本站资源基址拼；
 *   - 裸文件名：随包发的图（`ba.jpg`），交给 assetUrl 去打包资源里找。
 */
export function resolveBannerImage(imgurl, base = assetBase()) {
  if (!imgurl) return ''
  const value = String(imgurl)
  if (/^https?:\/\//i.test(value)) return value
  if (value.includes('/')) return resolveUploadUrl(value, base)
  return `img/common/${value}`
}

/**
 * 客服图标的地址。
 *
 * 库里存的是对象 key（`images/<前缀>/media/xxx.jpg`），要拼上站点资源域名才能取。
 * 这份逻辑以前有两份：首页弹窗一份、客服页（`product/cs.vue`）一份，而只有首页
 * 那份改成了走 resolveUploadUrl —— 客服页的还是 `return url`，把对象 key 原样
 * 塞进 `<img src>`，相对当前路径解析，必然 404。
 *
 * 只有域名没有路径的绝对地址（`https://cdn/`）当成没配：那种值渲染出来是个破图，
 * 不如返回空串让调用方回落到内置图标。
 */
export function resolveCustomerServiceIcon(icon, base = undefined) {
  const url = String(icon ?? '').trim()
  if (!url) return ''
  if (/^https?:\/\//i.test(url)) {
    try {
      const { pathname } = new URL(url)
      if (!pathname || pathname === '/') return ''
    } catch {
      return ''
    }
    return url
  }
  return base === undefined ? resolveUploadUrl(url) : resolveUploadUrl(url, base)
}
