import { ref } from 'vue'

/**
 * 带状态筛选的分页列表（充值记录 / 提现记录共用，规划书 §4.4.13–14）。
 *
 * 背景：后端**不支持按状态查询**（参数只有 pageNum/pageSize），所以状态
 * 筛选是客户端行为。全选时按普通分页拉；选中某个状态时**有界预取**——
 * 从当前游标起最多再取 `maxPrefetchPages` 页，凑满一页（pageSize 条命中的
 * 记录）或后端加载完为止，防止「点了 Pending 什么都没有，其实在第 4 页」。
 *
 * 组件协议（配 RefreshLoadList）：`fetchData({pageNum})` 返回 `{list}`；
 * `pageNum === 1` 表示初始加载或下拉刷新，游标与「已到底」标记都重置。
 * 游标由本模块自己维护——RefreshLoadList 的 pageNum 是按**展示列表**长度
 * 推的（过滤后就不是真实页码了），只把 `pageNum===1` 当重置信号用。
 *
 * @param {object} options
 * @param {(page: number) => Promise<Array<object>>} options.fetchPage 取第 page 页并映射；不足 pageSize 条视为到底
 * @param {(item: object) => string} options.kindOf 取记录的状态分组（success/failed/pending）
 * @param {number} [options.pageSize] 后端页大小（与 fetchPage 内一致）
 * @param {number} [options.maxPrefetchPages] 选中筛选后的有界预取页数上限
 * @returns {{
 *   selected: import('vue').Ref<string>,
 *   fetchData: (params: {pageNum: number}) => Promise<{list: Array<object>}>,
 *   reload: () => void,
 * }}
 */
export function usePagedStatusList({ fetchPage, kindOf, pageSize = 10, maxPrefetchPages = 5 }) {
  /** 当前筛选：'all' 或 kindOf 的返回值 */
  const selected = ref('all')
  let rawPage = 1
  let exhausted = false

  const resetCursor = () => {
    rawPage = 1
    exhausted = false
  }

  /** 取一页原始数据并推进游标；不足一页标记到底。 */
  const loadRawPage = async () => {
    const rows = await fetchPage(rawPage)
    rawPage += 1
    if (rows.length < pageSize) exhausted = true
    return rows
  }

  const fetchData = async ({ pageNum }) => {
    if (pageNum === 1) resetCursor()

    if (selected.value === 'all') {
      return { list: await loadRawPage() }
    }

    const collected = []
    let pagesFetched = 0
    while (collected.length < pageSize && pagesFetched < maxPrefetchPages && !exhausted) {
      const rows = await loadRawPage()
      pagesFetched += 1
      for (const row of rows) {
        if (kindOf(row) === selected.value) collected.push(row)
      }
    }
    return { list: collected }
  }

  return { selected, fetchData, reload: resetCursor }
}
