/**
 * 皮肤 favicon 的公共路径。
 *
 * favicon 在 `public/skin/{skin}/logo.png`，与页内 logo 同源（见各皮肤素材目录）。
 * 单独成文件是为了让 `vite.config.js`（构建时注入 index.html）与
 * `assetInventory.test.js`（校验每个皮肤的 favicon 落盘）共用同一份规则，
 * 避免三处各写一遍路径模板。
 *
 * @param {string} skin 皮肤 id，如 abinbev
 * @returns {string} 可直接写进 <link rel="icon"> 的路径
 */
export function skinFaviconPath(skin) {
  return `/skin/${skin}/logo.png?v=1.0.0`
}
