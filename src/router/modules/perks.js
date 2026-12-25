import CheckIn from '@/view/perks/checkIn.vue'
import DailySalary from '@/view/perks/dailySalary.vue'
import GiftCode from '@/view/perks/giftCode.vue'

/**
 * 福利线路由（规划书 §4.2、§4.4.18–4.4.20）。
 *
 * 三个都是二级页（无 tab），不做 keep-alive —— 每次进入重新 mount、重新取，
 * 领取状态/余额变化立即反映。领取类动作成功后都会 force 刷新余额（§9-A7）。
 */
export default [
  {
    path: '/check-in',
    name: 'CheckIn',
    component: CheckIn,
  },
  {
    path: '/daily-salary',
    name: 'DailySalary',
    component: DailySalary,
  },
  {
    path: '/gift-code',
    name: 'GiftCode',
    component: GiftCode,
    // Treasure tab: the reference site keeps the bottom bar and the typed code.
    meta: { showTabBar: true, keepAlive: true },
  },
]
