# ab-inbev-vue

多品牌会员端 H5：同一份代码通过四层皮肤体系构建四个站点。后端接口、路由、请求缓存与
安全约束与 `../wework-vue`、`../java01-vue` **完全一致**（financial-world core-api），
不新增、不修改任何后端接口。

| 皮肤 id | 品牌 | 国家 / 语言 | 域名 | 构建命令 |
|---------|------|-------------|------|----------|
| `abinbev` | AB InBev × Budweiser | 孟加拉 / `bn` | `ab-inbev.my` | `pnpm run build:prod:bangladesh:abinbev` |
| `philipsbd` | Philips | 孟加拉 / `bn` | `philips-bd.com` | `pnpm run build:prod:bangladesh:philips` |
| `rolex` | Rolex | 菲律宾 / `en` | `ph-rolex.com` | `pnpm run build:prod:philippines:rolex` |
| `starbucksci` | Starbucks | 科特迪瓦 / `fr` | `starbucks-ci.com` | `pnpm run build:prod:cotedivoire:starbucks` |

## 站点配置

| 维度 | `abinbev` | `philipsbd` | `rolex` | `starbucksci` |
|------|-----------|-----------|---------|-------------|
| 租户 | 孟加拉 | 孟加拉 | 菲律宾 | 科特迪瓦 |
| 区号 | `+880` | `+880` | `+63` | `+225` |
| 货币 | `৳ BDT` | `৳ BDT` | `₱ PHP` | `CFA XOF` |
| 时区 | `Asia/Dhaka` | `Asia/Dhaka` | `Asia/Manila`（UTC+8，无夏令时） | `Africa/Abidjan`（UTC+0，无夏令时） |
| 语言 | `bn`（en 回落） | `bn`（en 回落） | `en` | `fr`（en 回落） |
| 提现 | 银行账户 | 银行账户 | 电子钱包（`walletOnly`） | 站点 API 通道 |
| 标题 | `ab-inbev` | `Philips` | `rolex` | `Starbucks` |
| 品牌字标 | `ab-inbev` | `PHILIPS` | `ROLEX` | `STARBUCKS` |

共享布局 `skinSix`，页面/路由/组件完全复用。品牌名来自皮肤配置
`brandName` / `brandMark`，因为多个皮肤共用 `en` / `bn` / `fr` 语言模块，
不能把品牌写死在 i18n 里。

## 配色

### AB InBev（孟加拉）

| Token | 值 | 用途 |
|-------|----|------|
| `primary` | `#A22424` | Budweiser 红：主按钮、选中态、底栏激活 |
| `primaryDark` | `#7A1717` | 按压/深色红 |
| `text` | `#102F4C` | 海军蓝正文 |
| `textMuted` | `#6B7785` | 次级文字（白底 4.56:1） |
| `pageBg` | `#F4F6F7` | 冷灰页面底 |
| `cardBg` | `#FFFFFF` | 白色卡片 |
| `accent` | `#A22424` | 价格/强调词 |
| `brand-yellow` | `#F1D65F` | 金色装饰、底栏金线、会员卡渐变 |

### Philips（孟加拉）

| Token | 值 | 用途 |
|-------|----|------|
| `primary` | `#0079C2` | Philips 蓝：主按钮、选中态、底栏激活（白字 4.65:1） |
| `primaryDark` | `#005A93` | 按压/深蓝 |
| `text` | `#102A43` | 墨蓝正文（白卡 14.64:1） |
| `textMuted` | `#5F6F7E` | 次级文字（白底 5.17:1） |
| `pageBg` | `#F2F8FC` | 冰蓝白页面底 |
| `cardBg` | `#FFFFFF` | 白色卡片 |
| `accent` | `#0079C2` | 价格/强调词（白底 4.65:1） |
| `brand-yellow` | `#C7EBFB` | 淡青装饰、底栏青线、会员卡渐变 |

青色只做装饰；正文/价格用墨蓝和 Philips 蓝，保证白底对比度 ≥4.5:1。

### Starbucks（科特迪瓦）

| Token | 值 | 用途 |
|-------|----|------|
| `primary` | `#00704A` | Starbucks 绿：主按钮、选中态、底栏激活（白字 6.15:1） |
| `primaryDark` | `#1E3932` | 深浓缩绿：按压/深色块 |
| `text` | `#1E3932` | 深绿正文（白卡 12.45:1） |
| `textMuted` | `#6B6B6B` | 次级文字（白底 5.33:1） |
| `pageBg` | `#F2F0EB` | 奶油白页面底 |
| `cardBg` | `#FFFFFF` | 白色卡片 |
| `accent` | `#8A6D3B` | 价格/强调词（白底 4.85:1） |
| `brand-yellow` | `#C8A96A` | 香槟金装饰、底栏金线、会员卡渐变 |

金色只做装饰（字标描边、底栏下边线、会员卡渐变）；正文/价格分别用深绿和深金，
保证白底对比度 ≥4.5:1。

### Rolex（菲律宾）

| Token | 值 | 用途 |
|-------|----|------|
| `primary` | `#00573F` | Rolex 绿：主按钮、选中态、底栏激活 |
| `primaryDark` | `#003D2C` | 深森林绿 |
| `text` | `#12251F` | 墨绿正文（白卡 15.77:1） |
| `textMuted` | `#646B66` | 次级文字（白卡 5.38:1） |
| `pageBg` | `#F6F3EC` | 暖象牙页面底 |
| `cardBg` | `#FFFDF8` | 暖白卡片 |
| `accent` | `#8A671F` | 古金强调词（白卡 5.11:1） |
| `brand-yellow` | `#C9A227` | 亮金装饰、底栏金线、会员卡渐变 |

金色只做装饰；正文/价格分别用深绿和深金，保证白底对比度 ≥4.5:1。

## 相对 wework-vue 的改动

- 新增 `abinbev`、`philipsbd`、`rolex`、`starbucksci` 四个皮肤；旧 `wework` / `cocacolabd` 品牌与素材已移除。
- **内页参考站化**：首页改为「品牌条 → Banner → 双列功能卡 → 产品横滑」；
  产品/我的产品改为「余额卡 → 产品/我的产品分段 → 横向计划卡」；
  我的页改为「Logo + 手机号 → 余额卡 → 四宫格记录 → 我的产品/App → 服务 → 退出」；
  团队页改为「团队/佣金汇总 → 邀请卡 → 三级佣金卡」；充值页改为
  「红色顶栏 → 余额卡 → 3×3 金额网格 → 支付方式 → 提交 → 规则」；
  礼包码改为红色兑换卡 + 金色描边按钮。所有结构都复用主题 token，Rolex 自动变成
  绿/金版，Philips 变成蓝/青版。
- **登录/注册页**：全屏品牌场景 + 压暗层 + 品牌色描边字标 + 白色表单卡；
  AB 用啤酒场景，Philips 用灯泡/科技场景，Rolex 用腕表/表盒场景，
  Starbucks 用咖啡杯场景；表单业务逻辑未改。
- **首页品牌头**：AB 为海军蓝渐变 + 金色头像，Philips 为深蓝渐变 + 淡青头像，
  Rolex 为深绿渐变 + 金色头像，Starbucks 为浓缩绿渐变 + 香槟金头像；
  Invite / Gift 双卡按各自品牌色重算。
- **底栏与选中 chip**：品牌色胶囊 + 金色下边线。
- **素材**：每个皮肤目录各 29 个资源（自绘/重上色），logo 与 favicon 同源。
- **i18n**：品牌名改为 `{brand}` 占位，由 `resolveBrandName()` 注入；
  共享语言模块不残留任何单一品牌名，`localeParity.test.js` 会拦下旧品牌/旧市场词。
- **构建期 head**：`applySkinHead()` 同时改写 `lang`、`data-skin`、`title`、favicon，
  避免构建后首屏闪成另一个品牌的配色。

## 路由

与 `wework-vue` / `java01-vue` 保持同一套路由（含 `/c/:code` 邀请码前缀、
`/e/:payload` 加密入口、底部五个 keep-alive tab）：

```text
/login  /reg  /forgot-password  /client-ip
/home
/products  /products/:id  /my-products
/team  /team/detail  /profile
/check-in  /daily-salary  /gift-code
/concierge  /about  /platform-rules  /app-download
/fund-flow  /recharge  /recharge/result  /withdraw
/recharge-history  /withdraw-history  /recharge-appeal
/bank-card  /bank-card/add
```

## 开发与构建

```sh
pnpm install --frozen-lockfile
pnpm run dev                             # 默认 abinbev，端口 5682
pnpm run dev:bangladesh:abinbev          # 孟加拉 · AB InBev · bn
pnpm run dev:bangladesh:philips          # 孟加拉 · Philips · bn
pnpm run dev:philippines:rolex           # 菲律宾 · Rolex · en
pnpm run dev:cotedivoire:starbucks        # 科特迪瓦 · Starbucks · fr
pnpm run format                          # prettier
pnpm run test                            # 216 条契约测试（node --test）
pnpm run build:prod:bangladesh:abinbev   # AB InBev 生产包
pnpm run build:prod:bangladesh:philips   # Philips 生产包
pnpm run build:prod:philippines:rolex    # Rolex 生产包
pnpm run build:prod:cotedivoire:starbucks # Starbucks 生产包
```

> 四个构建都写入 `dist/`，后跑的覆盖前一个；发布时先确认 `VITE_SKIN` 再打包。

习惯用 make：

```sh
make help          # 列出全部目标
make dev-abinbev   # 孟加拉 · AB InBev（5682）
make dev-philips   # 孟加拉 · Philips（5682）
make dev-rolex     # 菲律宾 · Rolex（5682）
make dev-starbucks-ci # 科特迪瓦 · Starbucks（5682）
make verify        # 格式 + 测试 + 四套构建（最后落 abinbev 到 dist/）
make zip           # dist → dist.zip
```

## 环境变量

复制 `.env.example` 为 `.env.local`：

```dotenv
VITE_SKIN=rolex
VITE_API_URL_BANGLADESH_ABINBEV=https://<core-api-domain>
VITE_API_URL_BANGLADESH_PHILIPSBD=https://<core-api-domain>
VITE_API_URL_PHILIPPINES_ROLEX=https://<core-api-domain>
VITE_API_URL_COTEDIVOIRE_STARBUCKSCI=https://<core-api-domain>
# VITE_API_URL=https://<core-api-domain>   # 兜底
# VITE_DEV_API_URL=http://localhost:18080  # 本地代理目标
```

开发端口 `5682`，与 java01-vue（5678）、wework-vue（5680）错开。四个皮肤共用该端口，
同一时间起一个即可。

## 关键约束（与 wework-vue 一致）

- 接口零扩展：只用 java01-vue 已验证的 core-api 清单。
- 站点级内容 1 分钟缓存、`getSiteConfig` 30 分钟缓存、会员维度零缓存，由
  `src/api/apiWiring.test.js` 与 `src/theme/siteConfigRules.test.js` 钉住。
- 五个 tab（Home / Products / Treasure / Share / Account）走 keep-alive；会变的数据用 `useRevisitRefresh`。
- 所有 `v-html` 必须过 `sanitizeHtml()`。
- 邀请码位数/字符集/大小写取站点配置，注册页 `maxlength` 不写死。
- 产品三态、站点时区、提现净额/手续费公式、FormData 上传、登出清缓存等
  均继承 wework-vue 的实现与测试。
- `assetInventory.test.js` 要求**每个皮肤**“引用的图必须存在、目录里的图必须被引用”。

## 验证状态

本环境已执行：

```text
pnpm run format                                   ✅
pnpm run test                                     ✅ 216 pass / 0 fail
pnpm run build:prod:bangladesh:abinbev            ✅
pnpm run build:prod:bangladesh:philips            ✅
pnpm run build:prod:philippines:rolex             ✅
pnpm run build:prod:cotedivoire:starbucks         ✅
```

浏览器冒烟（Vite dev + Playwright，390×844 / 360×640）：四个皮肤的登录、注册、
首页、产品、我的、充值、忘记密码、关于我们均按各自配色渲染；后端未联调，页面数据为空态。
真实环境仍需跑 `make probe-all` / `make e2e`（core-api 可用时）与真机验证。

素材清单与品牌说明见：

- [doc/theme/ab-inbev/README.md](doc/theme/ab-inbev/README.md)
- [doc/theme/philipsbd/README.md](doc/theme/philipsbd/README.md)
- [doc/theme/rolex/README.md](doc/theme/rolex/README.md)
- [doc/theme/starbucksci/README.md](doc/theme/starbucksci/README.md)
- [doc/assets-pending.md](doc/assets-pending.md)
