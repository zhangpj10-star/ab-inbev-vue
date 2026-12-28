# Dove 卢旺达皮肤（doverwd）

站点：`dove.finance-rwd.com`。品牌与 `dove`（`dove.payaiu.com`）完全一致，国家参数按卢旺达官方配置。

四层配置：skins.js `doverwd` / themes.js `dove` / tenants.js `rwanda` / layouts.js `skinSix`。

- 语言：`en`（英语）；区号：`+250`；时区：`Africa/Kigali`；货币：`FRw RWF`（0 位小数）
- 配色：`src/assets/styles/tokens.scss` 的 `html[data-skin='dove'], html[data-skin='uganda'], html[data-skin='doverwd']`
- 素材目录：`src/assets/skin/doverwd/img/`（当前复制自 `uganda`，**上线前按需替换为品牌素材**）
- favicon：`public/skin/doverwd/logo.png`
- 环境变量：`VITE_API_URL_RWANDA_DOWERWD`
- 构建：`pnpm run build:prod:rwanda:doverwd`

改动素材后必须跑：`pnpm run test`（assetInventory 会查引用与孤儿图）、`pnpm run build:prod:rwanda:doverwd`。
