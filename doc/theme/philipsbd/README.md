# Philips 皮肤（philipsbd）

站点：孟加拉 · <https://philips-bd.com>（参考品牌：Philips）。
页面/接口实现与 `abinbev` 共用同一套 `skinSix` 布局；只换主题、资源、租户和语言。

## 四层配置

```js
// skins.js
philipsbd: {
  // assetDir is required because the theme id is `philips`.
  assetDir: 'philipsbd',
  themeId: 'philips',
  layoutId: 'skinSix',
  tenantId: 'bangladesh',
  locale: 'bn',
  appTitle: 'Philips',
  brandName: 'Philips',
  brandMark: 'PHILIPS',
}
```

- `themes.js`：主题 `philips`（Philips 蓝 + 青 + 冰蓝白，与 java01-vue 同色系）。
- `tenants.js`：`bangladesh`（+880 / ৳ BDT / Asia/Dhaka / 银行账户），与 AB InBev 共用。
- `layouts.js`：`skinSix`，与 AB InBev / Rolex 皮肤共用页面组件。
- 站点行 `skin` 必须填 `philipsbd`（与 java01-vue、console-ui 的皮肤下拉一致），
  这样 `/app/getSiteConfig` 下发的皮肤才能被本构建识别；填 `philips` 会被忽略。

## 配色 token

| Token | 值 | 说明 |
|-------|----|------|
| `--color-primary` | `#0079C2` | Philips 蓝，主按钮/选中态（白字 4.65:1） |
| `--color-primary-dark` | `#005A93` | 深蓝 |
| `--color-text` | `#102A43` | 深海军蓝正文（白卡 14.64:1） |
| `--color-text-muted` | `#5F6F7E` | 次级文字（白卡 5.17:1） |
| `--color-page-bg` | `#F2F8FC` | 冰蓝白页面底 |
| `--color-card-bg` | `#FFFFFF` | 白色卡片 |
| `--color-accent` | `#0079C2` | 强调词/价格（白卡 4.65:1） |
| `--brand-yellow` | `#C7EBFB` | 淡青装饰、底栏青线、会员卡渐变 |
| `--brand-amber` | `#005A93` | 白底金额/强调色（AA 对比） |
| `--titanium-1/2/3` | `#FFFFFF / #F2F8FC / #DCE9F2` | 冷色表面 |
| `--titanium-edge` | `rgba(16,42,67,.08)` | 冷色描边 |

青色只做装饰（字标描边、底栏下边线、会员卡渐变）；正文/价格分别用深海军蓝和
Philips 蓝，保证白卡对比度 ≥4.5:1。

## 资源

目录：`src/assets/skin/philipsbd/img/`（29 个文件，`assetInventory.test.js` 逐个核对）。

| 资源 | 来源/说明 |
|------|-----------|
| `logo.png` | 运营提供的官方字标（白底蓝字，缩放至 256×256），同时是 `public/skin/philipsbd/logo.png` favicon |
| `auth/photo-hero-lobby.jpg` | 自制灯泡 + 蓝色光晕场景（900×1500），登录/注册全屏背景 |
| `auth/photo-hero-desk.svg` | 客服台占位图，按 Philips 蓝/青重上色 |
| `home/photo-checkin-card.jpg` | 自制灯泡 + 显示器账单场景（904×486），首页 Banner 兜底 |
| 其余 3D 图标/SVG | 由 AB InBev 皮肤复制后按 Philips 蓝/青重新上色 |

替换素材只动 `src/assets/skin/philipsbd/`，不要碰 `abinbev` / `rolex`；替换后运行：

```sh
pnpm run test
pnpm run build:prod:bangladesh:philips
```

## 登录/注册页

- 全屏背景：`auth/photo-hero-lobby.jpg`（灯泡 + 蓝色光晕）+ 深蓝压暗层；
- 淡青描边字标：取 `resolveBrandMark()`（`PHILIPS`）；
- 白色表单卡：Philips 蓝标题、输入框前缀 `+880`、蓝色主按钮、底部蓝色切换链接；
- 业务逻辑不变：`useLogin` / `useRegister` 负责记住密码、邀请码规则、注册校验。

## 已知待办

- 品牌素材为自制矢量场景占位，上线前可替换为采买的 Philips 品牌/产品摄影图
  （保持 900×1500 竖版与底部文字安全区）。
- 孟加拉语文案与 `abinbev` 共用模块，上线前仍需母语校对。
- 后端联调、`make probe-all`、`make e2e` 待 core-api 环境可用后执行。
- 真机 iOS Safari（安全区、软键盘顶起）与银行提现表单需实测。
