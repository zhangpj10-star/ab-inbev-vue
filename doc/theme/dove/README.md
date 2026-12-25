# Dove 皮肤（dove）

四层配置：skins.js `dove` / themes.js `dove` / tenants.js `senegal` / layouts.js `skinSix`。

- 语言：`fr`；区号：`+221`；时区：`Africa/Dakar`；货币：`CFA XOF`
- 素材目录：`src/assets/skin/dove/img/`（当前复制自 `rolexsn`，**上线前替换为品牌素材**）
- favicon：`public/skin/dove/logo.png`
- 构建：`pnpm run build:prod:senegal:dove`

替换素材后必须跑：`pnpm run test`（assetInventory 会查引用与孤儿图）、`pnpm run build:prod:senegal:dove`。
