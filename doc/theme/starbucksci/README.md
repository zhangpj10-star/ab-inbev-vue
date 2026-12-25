# Starbucks 皮肤（starbucksci）

站点：科特迪瓦 · <https://starbucks-ci.com>（参考品牌：Starbucks）。
页面/接口实现与 `abinbev` 共用同一套 `skinSix` 布局；只换主题、资源、租户和语言。

## 四层配置

```js
// skins.js
starbucksci: {
  // assetDir is required because the theme id is `starbucks`.
  assetDir: 'starbucksci',
  themeId: 'starbucks',
  layoutId: 'skinSix',
  tenantId: 'cotedivoire',
  locale: 'fr',
  appTitle: 'Starbucks',
  brandName: 'Starbucks',
  brandMark: 'STARBUCKS',
}
```

- `themes.js`：主题 `starbucks`（Starbucks 绿 + 浓缩绿 + 香槟金 + 奶油白）。
- `tenants.js`：`cotedivoire`（+225 / CFA XOF / Africa/Abidjan；提现通道由站点 API 配置）。
- `layouts.js`：`skinSix`，与 AB InBev / Philips / Rolex 皮肤共用页面组件。
- 站点行 `skin` 必须填 `starbucksci`；后台/控制台的皮肤下拉需要先同步这个 id。

## 配色 token

| Token | 值 | 说明 |
|-------|----|------|
| `--color-primary` | `#00704A` | Starbucks 绿，主按钮/选中态（白字 6.15:1） |
| `--color-primary-dark` | `#1E3932` | 浓缩绿 |
| `--color-text` | `#1E3932` | 深绿正文（白卡 12.45:1） |
| `--color-text-muted` | `#6B6B6B` | 次级文字（白卡 5.33:1） |
| `--color-page-bg` | `#F2F0EB` | 奶油白页面底 |
| `--color-card-bg` | `#FFFFFF` | 白色卡片 |
| `--color-accent` | `#8A6D3B` | 价格/强调词（白卡 4.85:1） |
| `--brand-yellow` | `#C8A96A` | 香槟金装饰、底栏金线、会员卡渐变 |
| `--brand-amber` | `#8A6D3B` | 白底金额/强调色（AA 对比） |
| `--titanium-1/2/3` | `#FFFFFF / #F2F0EB / #E6E1D8` | 暖色表面 |
| `--titanium-edge` | `rgba(30,57,50,.08)` | 暖色描边 |

香槟金只做装饰（字标描边、底栏下边线、会员卡渐变）；正文/价格分别用浓缩绿和
深金，保证白卡对比度 ≥4.5:1。

## 资源

目录：`src/assets/skin/starbucksci/img/`（29 个文件，`assetInventory.test.js` 逐个核对）。

| 资源 | 来源/说明 |
|------|-----------|
| `logo.png` | 官方 Starbucks 绿色圆形字标（裁切缩放至 256×256），同时是 `public/skin/starbucksci/logo.png` favicon |
| `auth/photo-hero-lobby.jpg` | 自制外带咖啡杯 + 咖啡豆场景（900×1500），登录/注册全屏背景 |
| `auth/photo-hero-desk.svg` | 客服台占位图，按 Starbucks 绿/金重上色 |
| `home/photo-checkin-card.jpg` | 自制双咖啡杯 + 咖啡豆场景（904×486），首页 Banner 兜底 |
| 其余 3D 图标/SVG | 由 AB InBev 皮肤复制后按 Starbucks 绿/香槟金重新上色 |

替换素材只动 `src/assets/skin/starbucksci/`，不要碰其他皮肤目录；替换后运行：

```sh
pnpm run test
pnpm run build:prod:cotedivoire:starbucks
```

## 登录/注册页

- 全屏背景：`auth/photo-hero-lobby.jpg`（咖啡杯 + 咖啡豆）+ 深绿压暗层；
- 香槟金字标：取 `resolveBrandMark()`（`STARBUCKS`）；
- 白色表单卡：Starbucks 绿标题、输入框前缀 `+225`、绿色主按钮、底部绿色切换链接；
- 法语文案：`src/i18n/modules/fr/index.js`，与 `en` 逐 key 对齐；
- 业务逻辑不变：`useLogin` / `useRegister` 负责记住密码、邀请码规则、注册校验。

## 已知待办

- 品牌素材为自制矢量场景占位，上线前可替换为采买的 Starbucks 咖啡/门店摄影图
  （保持 900×1500 竖版与底部文字安全区）。
- 法语模块由英文底稿翻译并人工校正，上线前建议由法语母语者复核。
- 后端联调、`make probe-all`、`make e2e` 待 core-api 环境可用后执行。
- 真机 iOS Safari（安全区、软键盘顶起）与银行提现表单需实测。
