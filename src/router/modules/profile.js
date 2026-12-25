import Team from '@/view/myteam/index.vue'
import TeamDetail from '@/view/myteam/detail.vue'
import Profile from '@/view/profile/index.vue'

/**
 * 团队 / 我的（Network、Account tab，规划书 §4.2、§4.4.9–4.4.10）。
 *
 * - `/team`、`/profile`：tab 页（`showTabBar` + `keepAlive`），切回不重新 mount，
 *   会变的数据由页面用 useRevisitRefresh 声明；
 * - `/team/detail`：层级明细二级页，不做 keep-alive（每次进入按 `?layer=` 重新取）。
 */
export default [
  {
    path: '/team',
    name: 'Team',
    component: Team,
    meta: { showTabBar: true, keepAlive: true },
  },
  {
    path: '/team/detail',
    name: 'TeamDetail',
    component: TeamDetail,
  },
  {
    path: '/profile',
    name: 'Profile',
    component: Profile,
    meta: { showTabBar: true, keepAlive: true },
  },
]
