import { computed, onMounted } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAppStore } from '@/stores/app'
import { useRevisitRefresh } from '@/composables/useRevisitRefresh'
import { assetUrl } from '@/utils/asset'
import { appDownloadUrl } from '@/theme/siteConfig'
import { resolveBrandName } from '@/theme/skinContext'

/**
 * 「我的」页的菜单与入口显隐（规划书 §4.4.10、§9-H4）。
 *
 * 两块职责：
 * 1. **入口显隐标志**：签到（`signEnabled`）与日薪（`dailySalaryEnabled`）由站点
 *    配置决定，标志从 store 读 —— 挂载时 `loadMineFeatureFlags()` 取一次，切回
 *    「我的」再取一次（keep-alive 下 `onMounted` 只跑首次；被藏住的入口每次重拉，
 *    运营刚配好的功能本会话就能出现，见 store 的注释）。
 *    **fail-open**：取不到时默认显示，点进去由页面给空态，不把功能藏掉。
 * 2. **菜单分组**：ACTIVITIES / SERVICES / SETTINGS 三组条目，显隐与文案在这里
 *    统一维护（抽 composable 的理由与 java01-vue 一致：这种「不显眼但有业务
 *    含义」的显隐逻辑复制到第二处就会漏）。
 *
 * App download 条目只在站点配了地址时出现（空串 = 未配置），指向本项目自己的
 * `/app-download` 页（页面里按钮再做一次未配置判断）。
 *
 * @returns {{
 *   activityItems: import('vue').ComputedRef<Array<object>>,
 *   serviceItems: import('vue').ComputedRef<Array<object>>,
 *   settingItems: import('vue').ComputedRef<Array<object>>,
 * }}
 */
export function useMineMenu() {
  const { t } = useI18n()
  const brandName = resolveBrandName()
  const appStore = useAppStore()

  // 图标在 setup 里解析（$asset 查不到返回空串，不报错；换成渲染图时只动皮肤目录）。
  // TODO-ASSET: 3D 图标全部是自制 SVG 占位（等距 3D 精修）；待替换为渲染图（清单见 doc/assets-pending.md）。
  const icons = {
    checkIn: assetUrl('home/icon-calendar-check-3d.svg'),
    salary: assetUrl('home/icon-coins-3d.svg'),
    concierge: assetUrl('profile/icon-concierge-bell-3d.svg'),
    about: assetUrl('profile/icon-building-3d.svg'),
    rules: assetUrl('profile/icon-rules-3d.svg'),
    download: assetUrl('profile/icon-phone-3d.svg'),
  }

  onMounted(() => {
    void appStore.loadMineFeatureFlags()
  })

  // 切回「我的」tab 时再取一次：被藏住的入口每次重拉，已显示的入口零请求。
  useRevisitRefresh(() => {
    void appStore.loadMineFeatureFlags()
  })

  /** ACTIVITIES：签到 / 日薪（站点配置了才显示，fail-open）。 */
  const activityItems = computed(() => {
    const items = []
    if (appStore.signEnabled) {
      items.push({
        key: 'checkIn',
        label: t('profile.activities.checkIn'),
        to: '/check-in',
        icon: icons.checkIn,
      })
    }
    if (appStore.dailySalaryEnabled) {
      items.push({
        key: 'salary',
        label: t('profile.activities.salary'),
        to: '/daily-salary',
        icon: icons.salary,
      })
    }
    return items
  })

  /** SERVICES：客服 / 关于我们 / 平台规则（全部是真实页面）。 */
  const serviceItems = computed(() => [
    {
      key: 'concierge',
      label: t('profile.services.concierge'),
      to: '/concierge',
      icon: icons.concierge,
    },
    {
      key: 'about',
      label: t('profile.services.about', { brand: brandName }),
      to: '/about',
      icon: icons.about,
    },
    { key: 'rules', label: t('profile.services.rules'), to: '/platform-rules', icon: icons.rules },
  ])

  /** SETTINGS：Get the app（地址非空才显示）。 */
  const settingItems = computed(() => {
    if (!appDownloadUrl()) return []
    return [
      {
        key: 'download',
        label: t('profile.settings.download'),
        to: '/app-download',
        icon: icons.download,
      },
    ]
  })

  return { activityItems, serviceItems, settingItems }
}
