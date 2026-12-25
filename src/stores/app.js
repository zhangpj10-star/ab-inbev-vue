import { defineStore } from 'pinia'
import { ref } from 'vue'
import {
  getApiData,
  getDailySalaryInfo,
  getPlayerInfo,
  getSignBonusDetail,
  mapDailySalaryInfo,
  mapPlayerInfo,
  mapSignBonusDetail,
} from '@/api/mine.js'

const createDefaultPlayerInfo = () => ({
  amount: '0',
  moblie: '',
  moblie_qu: '',
  invitation: '',
  playerId: '',
  userid: '',
  hasPayPassword: false,
  raw: null,
})

export const useAppStore = defineStore('app', () => {
  const systemConfig = ref([])
  const playerInfo = ref(createDefaultPlayerInfo())
  const playerInfoLoaded = ref(false)
  const playerInfoLoading = ref(null)
  /** 上一次取回玩家信息的时刻，`maxAge` 据此判断还新不新鲜。 */
  const playerInfoLoadedAt = ref(0)
  /**
   * 站点是否配置了日薪（启用档位 > 0）。「我的」菜单据此决定显不显示日薪入口。
   *
   * 默认 true：菜单先显示，等 `loadMineFeatureFlags` 的回包落地再说 —— 一次
   * 请求失败不应把功能藏掉（宁可多显示，点进去由页面给出空态）。
   */
  const dailySalaryEnabled = ref(true)
  /** 本会话是否已取过日薪配置标志（站点级配置一次就不动，没必要反复取）。 */
  const dailySalaryEnabledLoaded = ref(false)
  /**
   * 站点是否配置了签到奖励（sign_bonus_config 有启用行）。语义与
   * `dailySalaryEnabled` 相同，fail-open 取向也相同。
   */
  const signEnabled = ref(true)
  /** 本会话是否已取过签到配置标志。 */
  const signEnabledLoaded = ref(false)
  /**
   * 最后一次发出的请求序号。**只有它可以落值。**
   *
   * 两件事都会让在途的回包作废：登出（换账号）和 `invalidatePlayerInfo()`
   * （刚动过钱）。没有这道闸的话，买产品那一下会这样错：导航触发的
   * getPlayerInfo 还在路上，会员点了确认购买，然后那个**购买之前发出**的回包
   * 落地、还顺手盖上「刚取过」的时间戳 —— 于是新鲜度窗口内切到「我的」
   * 看到的是买之前的余额，而且要等整个窗口过完才会纠正。
   *
   * 同时也挡住先发的慢请求覆盖后发的结果。
   */
  let latestRequest = 0

  const loadSystemConfig = async () => {
    return systemConfig.value
  }

  const getConfigValue = (key) => {
    const item = systemConfig.value.find((i) => i.configKey === key)
    return item ? item.configValue : null
  }

  /**
   * 取回玩家信息（余额、手机号、邀请码）。
   *
   * 三种新鲜度要求，对应三类调用方：
   * - 默认：取过就不再取（启动时那一次）。
   * - `maxAge`：这个窗口内算新鲜，过了才重新取。导航守卫用它 —— 切 tab
   *   每次都重新拉的话，转一圈就是四次请求，而余额在这几秒里不会变。
   * - `force`：无条件重新取。动过钱、而余额就显示在当前这一屏时用它
   *   （提现、签到、领日薪、领礼包码）。余额显示在别的屏时改用
   *   `invalidatePlayerInfo()`，省掉这一次请求，让下次导航去取。
   *
   * @param {{ force?: boolean, maxAge?: number }} [options] maxAge 单位毫秒
   * @returns {Promise<object>} 玩家信息
   */
  const loadPlayerInfo = async ({ force = false, maxAge = 0 } = {}) => {
    if (playerInfoLoaded.value && !force) {
      const fresh = maxAge <= 0 || Date.now() - playerInfoLoadedAt.value < maxAge
      if (fresh) return playerInfo.value
    }
    // force 不复用在途请求：它的意思是「我刚动过钱，要最新的」，而在途那个是
    // 动作之前发出的。复用它等于拿旧余额当新的。
    if (!force && playerInfoLoading.value) return playerInfoLoading.value

    const seq = (latestRequest += 1)
    let request
    request = getPlayerInfo()
      .then((res) => {
        const data = getApiData(res)
        // 发出之后有人登出或标记过期，这份回包已经作废：原样丢掉，
        // 时间戳也不盖，下一次带 maxAge 的调用会重新取。
        if (seq !== latestRequest || !data) return playerInfo.value
        playerInfo.value = {
          ...createDefaultPlayerInfo(),
          ...mapPlayerInfo(data),
          raw: data,
        }
        playerInfoLoaded.value = true
        playerInfoLoadedAt.value = Date.now()
        return playerInfo.value
      })
      .catch(() => playerInfo.value)
      .finally(() => {
        // 按**promise 身份**判断，不要按序号：`invalidatePlayerInfo()` 也会推进序号，
        // 用序号判断的话，动过钱之后这个指针就永远清不掉了 —— 往后每次调用都拿到
        // 一个早已完成的 promise 直接返回，余额从此到刷新页面前再也不更新。
        // 这里要回答的是「我还是不是当前那个在途请求」，那就是身份比较。
        if (playerInfoLoading.value === request) playerInfoLoading.value = null
      })

    playerInfoLoading.value = request
    return request
  }

  const resetPlayerInfo = () => {
    playerInfo.value = createDefaultPlayerInfo()
    playerInfoLoaded.value = false
    playerInfoLoading.value = null
    playerInfoLoadedAt.value = 0
    // 登出后在途的回包属于上一个账号，必须作废。
    latestRequest += 1
    // 日薪/签到配置标志同理：登出后「我的」页会重新 mount，换账号/换站要重新取。
    dailySalaryEnabled.value = true
    dailySalaryEnabledLoaded.value = false
    signEnabled.value = true
    signEnabledLoaded.value = false
  }

  /**
   * 把玩家信息标记为过期，下一次带 `maxAge` 的调用一定会重新取。
   *
   * 给「动了钱但这一屏不显示余额」的场合用：买产品在首页提交，余额却是在
   * 「我的」上显示的。不标记的话，买完在 maxAge 窗口内切过去看到的是旧余额。
   */
  const invalidatePlayerInfo = () => {
    playerInfoLoadedAt.value = 0
    latestRequest += 1
  }

  /**
   * 取回「站点配没配日薪 / 签到」标志，供「我的」菜单决定入口显隐。
   *
   * 已经显示的入口（标志为 true）一次就不动，不再重拉 —— 站点级配置，省请求；
   * **被藏住的入口（标志为 false）每次调用都重拉**：运营刚在后台配好签到 /
   * 日薪时，本会话里第一次取还没有配置，不重拉的话新入口要到下次登录才出现。
   * 两个标志各自失败各自重试，不互相拖累。默认 true 的兜底见
   * `dailySalaryEnabled` 的注释 —— 取不到时菜单照常显示，由页面自己给空态。
   */
  const loadMineFeatureFlags = async () => {
    const needSalary = !dailySalaryEnabledLoaded.value || dailySalaryEnabled.value === false
    const needSign = !signEnabledLoaded.value || signEnabled.value === false
    const [salaryRes, signRes] = await Promise.all([
      needSalary ? getDailySalaryInfo() : null,
      needSign ? getSignBonusDetail() : null,
    ])
    const salaryData = getApiData(salaryRes)
    if (salaryData) {
      dailySalaryEnabled.value = mapDailySalaryInfo(salaryData).enabled
      dailySalaryEnabledLoaded.value = true
    }
    const signData = getApiData(signRes)
    if (signData) {
      signEnabled.value = mapSignBonusDetail(signData).enabled
      signEnabledLoaded.value = true
    }
  }

  return {
    systemConfig,
    playerInfo,
    playerInfoLoaded,
    // 签到/日薪入口显隐标志：必须放在 return 里才算 store 的公共状态 ——
    // 之前定义了、也在 loadMineFeatureFlags 里更新，却漏在这里暴露，
    // 菜单那边读到的一直是 undefined（!undefined 恒为 true），两个入口被永远藏掉。
    signEnabled,
    signEnabledLoaded,
    dailySalaryEnabled,
    dailySalaryEnabledLoaded,
    loadSystemConfig,
    loadPlayerInfo,
    resetPlayerInfo,
    invalidatePlayerInfo,
    loadMineFeatureFlags,
    getConfigValue,
  }
})
