import { DEFAULT_SKIN, skins } from './skins.js'
import { skinFaviconPath } from './favicon.js'

/**
 * Rewrite index.html head + root skin marker for the current skin:
 * `<html lang>`, `data-skin`, `<title>` and favicon.
 *
 * One build emits one skin, but all four values are static HTML. Runtime
 * `initTheme()` can only fix title/lang/data-skin after JS loads; the favicon
 * cannot be changed at all. Rewriting them at build time avoids a flash of the
 * default palette (or another brand's favicon) before the first paint.
 *
 * Pure string function so `node --test` can verify it without Vite.
 *
 * @param {string} html index.html source text
 * @param {string} skin skin id, e.g. abinbev / rolex
 * @returns {string} rewritten HTML
 */
export function applySkinHead(html, skin = DEFAULT_SKIN) {
  // Unknown skins must fall back exactly like runtime resolveSkin(); otherwise
  // a stale skin id left in the site row would produce /skin/<old>/logo.png 404.
  const resolvedSkin = skins[skin] ? skin : DEFAULT_SKIN
  const config = skins[resolvedSkin]
  const locale = config.locale || 'en'
  const title = config.appTitle || ''
  return String(html)
    .replace(/<html lang="[^"]*"/, `<html lang="${locale}"`)
    .replace(/data-skin="[^"]*"/, `data-skin="${resolvedSkin}"`)
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`)
    .replace(/\/skin\/[^/"']+\/logo\.png(?:\?[^"']*)?/, skinFaviconPath(resolvedSkin))
}
