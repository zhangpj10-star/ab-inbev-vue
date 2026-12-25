import { computed, ref } from 'vue'
import { getApiData, mapPlayerChange, queryPlayerChangeList } from '@/api/mine'
import {
  buildFundFlow,
  groupFundFlowRecords,
  siteTodayKey,
  shiftDateKey,
  wallClockDateKey,
} from '@/utils/fundFlow'
import { getTenantConfig } from '@/utils/tenant'

/** 每页条数：规划书 §4.4.8 的窗口拉取自限（≠ 列表页的 10）。 */
const PAGE_SIZE = 50
/** 单次拉取的页数上限（防请求风暴，规划书 §4.4.8/§4.5）。 */
const MAX_PAGES = 5

/**
 * 资金流水（参考站 Activity，规划书 §4.4.8）。
 *
 * - `queryPlayerChangeList` 是**会员维度接口，禁止缓存**；按窗口拉取
 *   （pageSize=50，最多 5 页封顶），按 `createTime`（后端已按站点时区渲染的
 *   墙上时间串）过滤/分组，**不做二次时区换算**；
 * - 初始加载一直翻页到「覆盖上一周期（窗口×2）或到底或到 5 页」为止：
 *   趋势要上一周期，NET 只算窗口内；到 5 页还没覆盖完窗口就在页脚标
 *   `Partial data`；
 * - 明细列表直接渲染已加载记录（倒序），`loadMore` 再续一页，续到 5 页封顶。
 *
 * @returns {object} 页面用的状态与动作
 */
export function useFundFlow() {
  const timezone = getTenantConfig().timezone

  const days = ref(14)
  const records = ref([])
  const loading = ref(false)
  const finished = ref(false)
  const pages = ref(0)

  /** 请求序号：切窗口时在途的旧回包作废（与 store 的同款做法）。 */
  let seq = 0

  const windowStart = () => shiftDateKey(siteTodayKey(timezone), -(days.value - 1))
  const prevStart = () => shiftDateKey(windowStart(), -days.value)

  const fetchNextPage = async () => {
    const pageNum = Math.floor(records.value.length / PAGE_SIZE) + 1
    const res = await queryPlayerChangeList({ pageNum, pageSize: PAGE_SIZE })
    const data = getApiData(res, { list: [] })
    const rows = (data?.list ?? []).map(mapPlayerChange)
    records.value = records.value.concat(rows)
    pages.value += 1
    if (rows.length < PAGE_SIZE) finished.value = true
    return rows
  }

  /** 初始加载/切窗口：翻到覆盖上一周期（或到底、或到页数上限）。 */
  const load = async () => {
    const mySeq = (seq += 1)
    loading.value = true
    records.value = []
    finished.value = false
    pages.value = 0
    try {
      while (pages.value < MAX_PAGES && !finished.value) {
        const rows = await fetchNextPage()
        if (mySeq !== seq) return
        const oldest = rows[rows.length - 1]
        // 本页最早一条已经早于上一周期起点：窗口与上一周期的数据都齐了。
        if (!oldest || wallClockDateKey(oldest.createTime) < prevStart()) break
      }
    } catch {
      /* 拦截器已提示；保留已取到的部分，空数据由页面给空态 */
    } finally {
      if (mySeq === seq) loading.value = false
    }
  }

  /** 明细列表的「加载更多」：续一页，仍受 5 页封顶约束。 */
  const loadMore = async () => {
    if (loading.value || finished.value || pages.value >= MAX_PAGES) return
    loading.value = true
    try {
      await fetchNextPage()
    } catch {
      /* 同上 */
    } finally {
      loading.value = false
    }
  }

  const setDays = (value) => {
    if (days.value === value) return
    days.value = value
    load()
  }

  const summary = computed(() => buildFundFlow(records.value, { days: days.value, timezone }))
  const groups = computed(() => groupFundFlowRecords(records.value, siteTodayKey(timezone)))
  /** 还有没拉的记录（没到底且没到 5 页封顶）——明细列表的「加载更多」按钮。 */
  const hasMore = computed(() => !finished.value && pages.value < MAX_PAGES)
  /** 到页数封顶但没到底：趋势可能不完整，页脚标注。 */
  const partial = computed(() => !finished.value && pages.value >= MAX_PAGES)

  return {
    days,
    records,
    loading,
    finished,
    pages,
    summary,
    groups,
    hasMore,
    partial,
    load,
    loadMore,
    setDays,
  }
}
