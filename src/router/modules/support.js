import Concierge from '@/view/support/concierge.vue'
import About from '@/view/support/about.vue'
import PlatformRules from '@/view/support/platformRules.vue'
import AppDownload from '@/view/support/appDownload.vue'

/**
 * 客服 / 静态页路由（规划书 §4.2、§4.4.21–4.4.24）。
 *
 * 四个页面全是二级页（无 tabBar、无 keep-alive）：
 * - `/concierge`：客服渠道列表 + 快捷问题（后端无会话接口，不做聊天窗，§4.4.21）；
 * - `/about`：关于我们（`queryRuleDescription(classify=4)` 富文本）；
 * - `/platform-rules`：平台规则（`classify=1`，与首页公告共用同一份 1 分钟缓存）；
 * - `/app-download`：App 下载（地址取站点配置 `appDownloadUrl`，空串 = 未配置给空态）。
 *
 * 四页数据都是站点级内容（1 分钟缓存）或纯静态，每次进入 mount 不额外挂
 * 页面级缓存；一分钟内重复打开命中接口缓存（§9-A2 验收口径）。
 */
export default [
  {
    path: '/concierge',
    name: 'Concierge',
    component: Concierge,
  },
  {
    path: '/about',
    name: 'About',
    component: About,
  },
  {
    path: '/platform-rules',
    name: 'PlatformRules',
    component: PlatformRules,
  },
  {
    path: '/app-download',
    name: 'AppDownload',
    component: AppDownload,
  },
]
