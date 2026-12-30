# Dove 越南皮肤（dovevn）

站点：`dove.finance-vn.com`，站点编码：`dovevn`。品牌与 `dove`（塞内加尔）完全一致，国家参数按越南官方配置，界面语言为越南语 `vi`。

四层配置：skins.js `dovevn` / themes.js `dove` / tenants.js `vietnam` / layouts.js `skinSix`。

- 语言：`vi`（越南语，en 回落）；区号：`+84`；时区：`Asia/Ho_Chi_Minh`（UTC+7，无夏令时）；货币：`₫ VND`（0 位小数）
- 配色：`src/assets/styles/tokens.scss` 的 `html[data-skin='dovevn']`（与 `dove` 共用同一组 Dove 品牌色）
- 素材目录：`src/assets/skin/dovevn/img/`（当前复制自 `doverwd`，**上线前按需替换为品牌素材**）
- favicon：`public/skin/dovevn/logo.png`
- 环境变量：`VITE_API_URL_VIETNAM_DOVEVN`
- 构建：`pnpm run build:prod:vietnam:dovevn`

替换素材后必须跑：`pnpm run test`（assetInventory 会查引用与孤儿图）、`pnpm run build:prod:vietnam:dovevn`。
