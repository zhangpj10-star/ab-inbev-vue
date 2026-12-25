import FundFlow from '@/view/wallet/fundFlow.vue'
import Recharge from '@/view/wallet/recharge.vue'
import RechargeResult from '@/view/wallet/rechargeResult.vue'
import Withdraw from '@/view/wallet/withdraw.vue'
import RechargeHistory from '@/view/wallet/rechargeHistory.vue'
import WithdrawHistory from '@/view/wallet/withdrawHistory.vue'
import RechargeAppeal from '@/view/wallet/rechargeAppeal.vue'
import BankCard from '@/view/wallet/bankCard.vue'
import BankCardAdd from '@/view/wallet/addBankCard.vue'

/**
 * 钱包线路由（规划书 §4.2）。
 *
 * 全部是二级页（不带 tabBar、不做 keep-alive）：金额/订单状态每次进入都要
 * 重新取，keep-alive 只会让「刚提交完回来还是旧数字」。入口：
 * 首页 Top up / Cash out、我的页四宫格与 HISTORY 分组（M4 接）。
 *
 * `/bank-card` 的 `?select=1` 选择模式从提现页进入（见 §4.4.16），
 * 路由不带额外 meta；`/bank-card/add` 单独成页避免列表承担两次数据加载。
 */
export default [
  {
    path: '/fund-flow',
    name: 'FundFlow',
    component: FundFlow,
  },
  {
    path: '/recharge',
    name: 'Recharge',
    component: Recharge,
  },
  {
    // 充值结果页（支付提交后的落点）：充值页提交后 replace 进来、跳渠道付款
    // 返回（bfcache 恢复）时自动进来；渠道的「同步跳转地址」也可以直接配到这里
    // （`?orderNo=` 可选）。见 view/wallet/rechargeResult.vue 的头注释。
    path: '/recharge/result',
    name: 'RechargeResult',
    component: RechargeResult,
  },
  {
    path: '/withdraw',
    name: 'Withdraw',
    component: Withdraw,
  },
  {
    path: '/recharge-history',
    name: 'RechargeHistory',
    component: RechargeHistory,
  },
  {
    path: '/withdraw-history',
    name: 'WithdrawHistory',
    component: WithdrawHistory,
  },
  {
    path: '/recharge-appeal',
    name: 'RechargeAppeal',
    component: RechargeAppeal,
  },
  {
    path: '/bank-card',
    name: 'BankCard',
    component: BankCard,
  },
  {
    path: '/bank-card/add',
    name: 'BankCardAdd',
    component: BankCardAdd,
  },
]
