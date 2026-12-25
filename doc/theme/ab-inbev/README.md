# AB InBev 皮肤（abinbev）

参考站：<https://ab-inbev.my/>（登录页与站内卡片）。本目录记录皮肤资源、配色和
替换约定；页面/接口实现与 `../wework-vue` 相同。

## 四层配置

```js
// skins.js
abinbev: {
  themeId: 'abinbev',
  layoutId: 'skinSix',
  tenantId: 'bangladesh',
  locale: 'bn',
  appTitle: 'ab-inbev',
}
```

- `themes.js`：主题 `abinbev`（红 / 海军蓝 / 冷灰白）。
- `tenants.js`：`bangladesh`（+880 / ৳ BDT / Asia/Dhaka / 银行账户）。
- `layouts.js`：`skinSix`，与 wework-vue 共用页面组件。

## 配色 token

| Token | 值 | 说明 |
|-------|----|------|
| `--color-primary` | `#A22424` | Budweiser 红，主按钮/选中态 |
| `--color-primary-dark` | `#7A1717` | 深红 |
| `--color-text` | `#102F4C` | 海军蓝正文 |
| `--color-text-muted` | `#6B7785` | 次级文字 |
| `--color-page-bg` | `#F4F6F7` | 页面底 |
| `--color-card-bg` | `#FFFFFF` | 卡片 |
| `--color-accent` | `#A22424` | 价格/强调词 |
| `--brand-yellow` | `#F1D65F` | 金色装饰/下边线 |
| `--brand-red` | `#A22424` | 品牌红 |
| `--brand-amber` | `#C99A2E` | 深金 |
| `--titanium-1/2/3` | `#FFFFFF / #F4F6F7 / #E6EBEF` | 冷色表面 |
| `--titanium-edge` | `rgba(16,47,76,.08)` | 冷色描边 |
| `--ink-50/100/200` | `#F7F9FA / #E9EEF2 / #CFD8E0` | 旧中性面（骨架、PIN 键盘、菜单行） |
| `--color-divider` | `rgba(16,47,76,.08)` | 输入框/卡片描边 |

金色只做装饰（字标、底栏下边线、会员卡渐变），正文/价格统一用红色 `accent`，
保证白底对比度 ≥ 4.5:1。

## 资源

目录：`src/assets/skin/abinbev/img/`（29 个文件，`assetInventory.test.js` 逐个核对
“引用存在 + 无孤儿图”）。

| 资源 | 来源/说明 |
|------|-----------|
| `logo.png` | 自制 AB 盾牌字标（256×256），同时是 `public/skin/abinbev/logo.png` favicon |
| `auth/photo-hero-lobby.jpg` | 自制啤酒杯 + 酒瓶场景（900×1500），登录/注册全屏背景 |
| `auth/photo-hero-desk.svg` | 客服台占位图，红/海军蓝/金重上色 |
| `home/photo-checkin-card.jpg` | 自制首页 Banner / 签到卡啤酒场景（904×486） |
| 其余 3D 图标/SVG | 由旧皮肤复制后按 AB 红/海军蓝重新上色 |

替换素材只动 `src/assets/skin/abinbev/`，不要碰其他目录；替换后运行：

```sh
pnpm run test
pnpm run build:prod
```

## 登录/注册页

- 全屏背景：`auth/photo-hero-lobby.jpg` + 海军蓝渐变压暗层；
- 金色描边字标：取 `resolveAppTitle()`（`ab-inbev`）；
- 白色表单卡：红色标题、输入框前缀 `+880`、红色主按钮、底部红色切换链接；
- 业务逻辑不变：`useLogin` / `useRegister` 负责记住密码、邀请码规则、注册校验。

## 已知待办

- 参考站为真实摄影素材；本仓库用自制矢量场景占位，上线前可替换为采买的
  啤酒/品牌摄影图（保持 4:3 与底部文字安全区）。
- 孟加拉语文案由模板翻译而来，上线前建议母语校对（重点：产品说明、客服文案）。
- 后端联调、`make probe-all`、`make e2e` 待 core-api 环境可用后执行。

## 多皮肤注意

本仓库现在同时维护 `abinbev`、`philipsbd`、`rolex`、`starbucksci` 四个皮肤。品牌名/字标来自
`src/theme/skins.js` 的 `brandName` / `brandMark`，不要写死在 i18n 或页面里：

- 页内品牌名：`resolveBrandName()`（`@/theme/skinContext`）；
- 登录页字标 / 徽章：`resolveBrandMark()`；
- 共享语言模块里的品牌文案统一用 `{brand}` 占位，调用 `t(...)` 时传入。

新增皮肤时同步四层配置 + `src/assets/skin/{skin}/` + `public/skin/{skin}/logo.png`
+ `package.json` / Makefile 构建命令，并跑 `pnpm run test` / 全部 `build:prod`。

## 参考站内页结构（2026-11 调整）

内页已按 `ab-inbev.my` 重排，不再使用原来的编辑风会员卡首页：

- 首页：品牌条（品牌名 + 手机号）→ Banner → 双列功能卡（充值/提现/签到/客服/
  我的产品/日薪）→ 产品横滑卡。
- 产品 / 我的产品：红色余额卡（余额 + 推广收益）→ Products / My products 分段 →
  横向计划卡（图片左、名称/日收益/周期/价格/购买按钮右）。
- 我的：Logo + 手机号 → 余额卡 → 四宫格（银行卡/余额记录/充值记录/提现记录）→
  我的产品/App → Activities/Services → 退出。
- 团队：团队人数/总佣金红卡 → 邀请卡（码/链接/复制）→ 三级佣金卡 1/2/3。
- 充值：红色顶栏 → 余额卡 → 3×3 金额网格 → 支付方式（bKash/Nagad）→
  内联提交 → 规则卡。
- 礼包码：作为第五个底部 tab（Treasure / ধনভাণ্ডার），红色兑换卡 + 金色描边按钮。
- 底部导航：五个 tab（Today / Plans / Treasure / Share / Account），白底、品牌色
  激活图标 + 金色下边线。

所有这些结构只使用主题 token，Rolex 皮肤自动呈现为绿/金版本。
