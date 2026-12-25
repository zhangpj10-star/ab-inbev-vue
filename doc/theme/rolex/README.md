# Rolex 皮肤（rolex）

站点：菲律宾 · <https://ph-rolex.com>（参考品牌：Rolex）。
页面/接口实现与 `abinbev` 共用同一套 `skinSix` 布局；只换主题、资源、租户和语言。

## 四层配置

```js
// skins.js
rolex: {
  themeId: 'rolex',
  layoutId: 'skinSix',
  tenantId: 'philippines',
  locale: 'en',
  appTitle: 'rolex',
  brandName: 'Rolex',
  brandMark: 'ROLEX',
}
```

- `themes.js`：主题 `rolex`（Rolex 绿 + 古金 + 暖象牙）。
- `tenants.js`：`philippines`（+63 / ₱ PHP / Asia/Manila / `walletOnly`）。
- `layouts.js`：`skinSix`，与 AB InBev 皮肤共用页面组件。

## 配色 token

| Token | 值 | 说明 |
|-------|----|------|
| `--color-primary` | `#00573F` | Rolex 绿，主按钮/选中态（白字 8.62:1） |
| `--color-primary-dark` | `#003D2C` | 深森林绿 |
| `--color-text` | `#12251F` | 墨绿正文（白卡 15.77:1） |
| `--color-text-muted` | `#646B66` | 次级文字（白卡 5.38:1） |
| `--color-page-bg` | `#F6F3EC` | 暖象牙页面底 |
| `--color-card-bg` | `#FFFDF8` | 暖白卡片 |
| `--color-accent` | `#8A671F` | 古金强调词/价格（白卡 5.11:1） |
| `--brand-yellow` | `#C9A227` | 亮金装饰、底栏金线、会员卡渐变 |
| `--titanium-1/2/3` | `#FFFDF8 / #F6F3EC / #EAE3D3` | 暖色表面 |
| `--titanium-edge` | `rgba(18,37,31,.08)` | 暖色描边 |

金色只做装饰（字标、底栏下边线、会员卡渐变）；正文/价格分别用深绿/深金，
保证白卡对比度 ≥4.5:1。

## 资源

目录：`src/assets/skin/rolex/img/`（29 个文件，`assetInventory.test.js` 逐个核对）。

| 资源 | 来源/说明 |
|------|-----------|
| `logo.png` | 自制 Rolex 皇冠字标（256×256），同时是 `public/skin/rolex/logo.png` favicon |
| `auth/photo-hero-lobby.jpg` | 自制腕表 + 表盒场景（900×1500），登录/注册全屏背景 |
| `auth/photo-hero-desk.svg` | 客服台占位图，按 Rolex 绿/金重上色 |
| `home/photo-checkin-card.jpg` | 自制首页 Banner / 签到卡腕表场景（904×486） |
| 其余 3D 图标/SVG | 由 AB InBev 皮肤复制后按 Rolex 绿/金重新上色 |

替换素材只动 `src/assets/skin/rolex/`，不要碰 `abinbev`；替换后运行：

```sh
pnpm run test
pnpm run build:prod:philippines:rolex
```

## 登录/注册页

- 全屏背景：`auth/photo-hero-lobby.jpg`（腕表 + 表盒）+ 深绿压暗层；
- 金色描边字标：取 `resolveBrandMark()`（`ROLEX`）；
- 白色（暖白）表单卡：古金标题、输入框前缀 `+63`、绿色主按钮、底部金色切换链接；
- 业务逻辑不变：`useLogin` / `useRegister` 负责记住密码、邀请码规则、注册校验。

## 已知待办

- 参考站素材为真实摄影；本仓库用自制矢量场景占位，上线前可替换为采买的
  腕表/表盒摄影图（保持 900×1500 竖版与底部文字安全区）。
- 后端联调、`make probe-all`、`make e2e` 待 core-api 环境可用后执行。
- 真机 iOS Safari（安全区、软键盘顶起）与菲律宾电子钱包表单需实测。
