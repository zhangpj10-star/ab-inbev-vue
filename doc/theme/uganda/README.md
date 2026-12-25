# Dove 乌干达皮肤（uganda）

站点：`uganda.payaiu.com`。品牌与 `dove`（`devo.payaiu.com`）完全一致，国家参数按乌干达官方配置。

四层配置：skins.js `uganda` / themes.js `dove` / tenants.js `uganda` / layouts.js `skinSix`。

- 语言：`en`（英语）；区号：`+256`；时区：`Africa/Kampala`；货币：`USh UGX`（0 位小数）
- 配色：`src/assets/styles/tokens.scss` 的 `html[data-skin='dove'], html[data-skin='uganda']`
- 素材目录：`src/assets/skin/uganda/img/`（当前复制自 `dove`，**上线前按需替换为品牌素材**）
- favicon：`public/skin/uganda/logo.png`
- 环境变量：`VITE_API_URL_UGANDA_UGANDA`
- 构建：`pnpm run build:prod:uganda:uganda`

改动素材后必须跑：`pnpm run test`（assetInventory 会查引用与孤儿图）、`pnpm run build:prod:uganda:uganda`。
