import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import discardComments from 'postcss-discard-comments'
import pxtorem from 'postcss-pxtorem'
import Components from 'unplugin-vue-components/vite'
import { VantResolver } from 'unplugin-vue-components/resolvers'
import { DEFAULT_SKIN } from './src/theme/skins.js'
import { resolveDevProxyTarget } from './src/theme/api.js'
import { applySkinHead } from './src/theme/head.js'

/**
 * 去掉 vant 图标字体里的外部 CDN 源。
 *
 * `vant/lib/index.css` 的 `vant-icon` @font-face 有两条 src：内嵌 data: woff2
 * （真正的图标字体）和 `//at.alicdn.com/...woff` 回退。浏览器会去请求那条外部
 * 回退（即使页面没有 van-icon 元素），既拖慢首屏又会被我们自己的 CSP
 * `font-src 'self' data:` 拦下并报错。删掉外部那条，内嵌那条照常可用。
 */
const stripVantIconCdn = {
  postcssPlugin: 'strip-vant-icon-cdn',
  Declaration(decl) {
    if (decl.value && decl.value.includes('at.alicdn.com')) {
      decl.value = decl.value.replace(
        /,\s*url\(['"]?[^)]*at\.alicdn\.com[^)]*\)(\s*format\([^)]*\))?/gi,
        '',
      )
    }
  },
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // loadEnv 第三参传 '' 表示不过滤 VITE_ 前缀，能读到自定义键。
  const env = loadEnv(mode, process.cwd(), '')
  const isStrip = mode === 'production' || mode === 'test'
  const devProxyTarget =
    resolveDevProxyTarget(env, env.VITE_SKIN || DEFAULT_SKIN) || 'http://localhost:18080'

  return {
    base: '/',
    plugins: [
      vue(),
      // 本项目不启用 vueDevTools（生产构建会多一段注入）。
      Components({
        resolvers: [VantResolver({ importStyle: false })],
        dts: false,
      }),
      {
        // One build emits one skin: rewrite the default abinbev title, lang and
        // favicon in index.html to the current VITE_SKIN values. Runtime
        // initTheme can only fix title/lang, not the favicon or the first paint.
        name: 'skin-head',
        transformIndexHtml(html) {
          return applySkinHead(html, env.VITE_SKIN || DEFAULT_SKIN)
        },
      },
      {
        // 额外产出 .gz 产物，便于审视首屏体积（部署侧仍按原文件取用）。
        name: 'vite-gzip-build',
        apply: 'build',
        async generateBundle(options, bundle) {
          const { gzipSync } = await import('node:zlib')
          const re = /\.(js|css|html|svg|json|txt|xml|wasm)$/
          for (const [fileName, output] of Object.entries(bundle)) {
            if (!re.test(fileName)) continue
            const content = output.type === 'asset' ? output.source : output.code
            const buf = Buffer.isBuffer(content) ? content : Buffer.from(content)
            const gz = gzipSync(buf, { level: 9 })
            this.emitFile({
              type: 'asset',
              fileName: `${fileName}.gz`,
              source: gz,
            })
          }
        },
      },
    ],
    resolve: {
      extensions: ['.mjs', '.js', '.ts', '.jsx', '.tsx', '.json', '.vue'],
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
        '@api': fileURLToPath(new URL('./src/api', import.meta.url)),
        '@stores': fileURLToPath(new URL('./src/stores', import.meta.url)),
        '@assets': fileURLToPath(new URL('./src/assets/skin', import.meta.url)),
      },
    },
    css: {
      preprocessorOptions: {
        scss: {
          additionalData: `@use "@/assets/styles/mixins.scss" as *;`,
        },
      },
      // 自动把 px 转 rem（rootValue 16）；bootstrap 里按视口宽度设置根字号。
      postcss: {
        plugins: [
          pxtorem({
            rootValue: 16,
            propList: ['*'],
            exclude: /node_modules/i,
            minPixelValue: 2,
            mediaQuery: false,
            replace: true,
          }),
          // 处理 node_modules 里的 CSS（pxtorem 已排除）：删掉 vant 图标字体的
          // 外部 CDN 回退源，见文件顶部说明。
          stripVantIconCdn,
          ...(isStrip ? [discardComments({ removeAll: true })] : []),
        ],
      },
    },
    build: isStrip
      ? {
          modulePreload: false,
          minify: 'terser',
          terserOptions: {
            compress: {
              drop_debugger: true,
            },
            format: {
              comments: false,
            },
          },
        }
      : undefined,

    server: {
      host: true,
      // Deliberately offset from java01-vue (5678) and wework-vue (5680), so
      // all three projects can run at the same time.
      port: 5682,
      proxy: {
        '/api': {
          target: devProxyTarget,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, ''),
        },
      },
    },
  }
})
