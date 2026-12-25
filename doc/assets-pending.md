# ab-inbev-vue 待采买 / 待替换素材清单

> 现状：全部素材为自制 SVG / 矢量场景占位。目录规范：
> `src/assets/skin/{skin}/img/{域}/…`；引用一律 `assetUrl('域/文件名')`。
> 资源缺失时 `assetUrl` 返回空串且不报错，替换后**必须**跑 `pnpm run test`
> （`assetInventory.test.js` 会核对“引用存在 + 无孤儿图”）。
>
> 红线：禁止从参考站下载/热链任何图片；品牌 logo 由业务提供，不要自行从网络
> 扒取；所有素材须有可再分发授权记录。

## 1. 当前已落地的品牌素材（AB InBev / Philips / Rolex / Starbucks 同名各一套，共 29 个/皮肤）

| 文件 | 尺寸 | 用途 |
|---|---|---|
| `logo.png` | 256×256 | 页内 logo 兜底 / favicon |
| `auth/photo-hero-lobby.jpg` | 900×1500 | 登录 / 注册全屏背景 |
| `auth/photo-hero-desk.svg` | 780×520 | 忘记密码 hero |
| `home/photo-checkin-card.jpg` | 904×486 | 首页 Banner 兜底 / 签到卡 |
| `support/photo-building.svg` | 780×520 | 关于我们 / App 下载 hero |
| `support/photo-app-mock.svg` | 260×520 | App 下载手机 mock |
| `support/photo-desk.svg` | 780×520 | 客服页头 |
| `common/icon-cs.svg` | 96×96 | 客服渠道图标兜底 |
| `product/photo-fallback-room-1/2/3.svg` | 1080×810 | 产品图兜底（按序轮换） |

## 2. 建议采买 / 替换的摄影图

| # | 目标文件 | 建议尺寸(2x) | 用途 | 构图提示 |
|---|---|---|---|---|
| 1 | `auth/photo-hero-lobby.jpg` | 1800×3000 | 登录 / 注册 | 竖版品牌场景；四周压暗，中间留给白色表单卡；不要文字/真人正脸 |
| 2 | `home/photo-checkin-card.jpg` | 1560×840 | 首页 Banner / 签到卡 | 横向品牌场景；**左下 1/3 留白色文字安全区** |
| 3 | `support/photo-building.svg` | 1560×1040 | 关于我们 / App 下载 | 夜景建筑/精品店；**左下 1/3 是 logo 徽章安全区** |
| 4 | `auth/photo-hero-desk.svg` | 1560×1120 | 忘记密码 | 客服台/前台；底部压暗 |
| 5 | `support/photo-desk.svg` | 1560×840 | 客服页头 | 横向客服台；左侧为 chip 安全区 |

替换时保持文件名和扩展名不变；若改扩展名，必须同步 `assetUrl(...)` 字面量与
`assetInventory.test.js` 的扩展名清单。

## 3. 3D / 图标占位（当前 29 个/皮肤）

统一规格 512×512 PNG-24 透明底（渠道小图标 96×96）。当前为自制 SVG：

| 域 | 文件 | 用在 |
|---|---|---|
| home | `icon-calendar-check-3d` / `icon-coins-3d` / `icon-gift-3d` | 签到/日薪、活动卡、礼包码 |
| products | `icon-stack-3d` / `icon-hourglass-3d` / `icon-chart-3d` | 产品介绍/团队页步骤 |
| profile | `icon-building-3d` / `icon-concierge-bell-3d` / `icon-phone-3d` / `icon-rules-3d` | 我的页服务/关于/规则/下载 |
| team | `icon-people-3d` / `icon-coins-3d` | 团队页步骤卡 |
| wallet | `icon-card-3d` / `icon-cashout-wallet-3d` / `icon-line-card` / `icon-receipt-3d` / `icon-trend-3d` | 银行卡/提现/流水/记录页 |
| perks | `icon-gift-box-3d` | 礼包码页 |

## 4. 非图片、待业务确认的静态文案

- 客服服务时间 `09:00-18:00` 与「We usually reply within 5 minutes」：
  `src/i18n/modules/{en,bn}/index.js` → `support.concierge.hours` / `reply`。
- App 版本号 / 包大小：故意不展示（无接口回传包信息）。
- 孟加拉语文案需母语校对（重点：产品说明、客服文案、平台规则）。

## 5. Rolex 皮肤（`src/assets/skin/rolex/`）

与 AB InBev 同一套 29 个资源，按 Rolex 绿/金重新上色；重点替换项：

| 文件 | 尺寸 | 用途 | 建议 |
|---|---|---|---|
| `logo.png` | 256×256 | 页内 logo / favicon | 皇冠 + ROLEX 字标 |
| `auth/photo-hero-lobby.jpg` | 900×1500 | 登录/注册全屏背景 | 腕表/表盒实拍，深绿低光 |
| `home/photo-checkin-card.jpg` | 904×486 | 首页 Banner / 签到卡 | 腕表+金色点缀；左侧留白色文字安全区 |
| `auth/photo-hero-desk.svg` | 780×520 | 忘记密码 hero | 客服台/精品店前台，Rolex 绿/金 |
| `support/photo-building.svg` | 780×520 | 关于我们 / App 下载 | 夜景精品店/总部，深绿暖光 |

商业摄影须有可再分发授权；不要从 Rolex 官网或参考站下载/热链图片。

## 6. Philips 皮肤（`src/assets/skin/philipsbd/`）

与 AB InBev 同一套 29 个资源，按 Philips 蓝/青重新上色；重点替换项：

| 文件 | 尺寸 | 用途 | 建议 |
|---|---|---|---|
| `logo.png` | 256×256 | 页内 logo / favicon | 运营提供的白底蓝字官方字标 |
| `auth/photo-hero-lobby.jpg` | 900×1500 | 登录/注册全屏背景 | 灯泡/智能家居实拍，深蓝低光 |
| `home/photo-checkin-card.jpg` | 904×486 | 首页 Banner / 签到卡 | 显示器/灯泡产品场景；左侧留文字安全区 |
| `auth/photo-hero-desk.svg` | 780×520 | 忘记密码 hero | 客服台/体验店前台，Philips 蓝/青 |
| `support/photo-building.svg` | 780×520 | 关于我们 / App 下载 | 夜景办公楼/体验店，深蓝冷光 |

商业摄影须有可再分发授权；不要从 Philips 官网或参考站下载/热链图片。

## 7. Starbucks 皮肤（`src/assets/skin/starbucksci/`）

与 AB InBev 同一套 29 个资源，按 Starbucks 绿/香槟金重新上色；重点替换项：

| 文件 | 尺寸 | 用途 | 建议 |
|---|---|---|---|
| `logo.png` | 256×256 | 页内 logo / favicon | 官方绿色圆形字标（已裁切） |
| `auth/photo-hero-lobby.jpg` | 900×1500 | 登录/注册全屏背景 | 咖啡杯/咖啡豆实拍，深绿低光 |
| `home/photo-checkin-card.jpg` | 904×486 | 首页 Banner / 签到卡 | 咖啡杯+咖啡豆产品场景；左侧留文字安全区 |
| `auth/photo-hero-desk.svg` | 780×520 | 忘记密码 hero | 客服台/门店前台，Starbucks 绿/金 |
| `support/photo-building.svg` | 780×520 | 关于我们 / App 下载 | 夜景门店/办公楼，深绿暖光 |

商业摄影须有可再分发授权；不要从 Starbucks 官网或参考站下载/热链图片。
