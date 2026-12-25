import assert from 'node:assert/strict'
import test from 'node:test'

import { usePagedStatusList } from './usePagedStatusList.js'

/** 造一页 10 条记录：status 从 0 到 9，筛选用 kind。 */
const makePage = (page, statuses) =>
  statuses.map((status, index) => ({ orderNo: `${page}-${index}`, status }))

const makeFetcher = (pages) => {
  const calls = []
  const fetchPage = async (page) => {
    calls.push(page)
    return (pages[page - 1] ?? []).map((row) => ({ ...row }))
  }
  return { fetchPage, calls }
}

test('全选：按真实页码逐页拉，不足一页算到底', async () => {
  const { fetchPage, calls } = makeFetcher([
    makePage(1, [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]),
    makePage(2, [1, 1, 1]),
  ])
  const { fetchData } = usePagedStatusList({
    fetchPage,
    kindOf: (item) => (item.status === 1 ? 'success' : 'pending'),
  })

  const first = await fetchData({ pageNum: 1 })
  assert.equal(first.list.length, 10)
  const second = await fetchData({ pageNum: 2 })
  assert.equal(second.list.length, 3)
  // 到底之后再调用不会继续请求（展示层通常已 finished，这里防御性验证）。
  const third = await fetchData({ pageNum: 3 })
  assert.equal(third.list.length, 0)
  assert.deepEqual(calls, [1, 2, 3])
})

test('筛选：有界预取直到凑满一页（最多 5 页）', async () => {
  // 第 1 页全是 pending，第 2 页 2 条 success 混 8 条 pending，
  // 第 3 页 8 条 success——凑满 10 条 success 需要 3 页。
  const { fetchPage, calls } = makeFetcher([
    makePage(1, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]),
    makePage(2, [1, 0, 0, 0, 0, 0, 0, 0, 0, 1]),
    makePage(3, [1, 1, 1, 1, 1, 1, 1, 1, 0, 0]),
  ])
  const { selected, fetchData } = usePagedStatusList({
    fetchPage,
    kindOf: (item) => (item.status === 1 ? 'success' : 'pending'),
  })
  selected.value = 'success'
  const result = await fetchData({ pageNum: 1 })
  assert.equal(result.list.length, 10)
  assert.ok(result.list.every((item) => item.status === 1))
  assert.deepEqual(calls, [1, 2, 3])
})

test('筛选：预取页数封顶（5 页不够就按已有记录给，不无限翻）', async () => {
  // 20 页 pending，永远凑不满 success：只允许翻 5 页。
  const pendingPage = makePage(0, [0, 0, 0, 0, 0, 0, 0, 0, 0, 0])
  const { fetchPage, calls } = makeFetcher(Array.from({ length: 20 }, () => pendingPage))
  const { selected, fetchData } = usePagedStatusList({
    fetchPage,
    kindOf: (item) => (item.status === 1 ? 'success' : 'pending'),
  })
  selected.value = 'success'
  const result = await fetchData({ pageNum: 1 })
  assert.equal(result.list.length, 0)
  assert.equal(calls.length, 5)
})

test('pageNum=1 重置游标（切筛选 / 下拉刷新后从第一页重新预取）', async () => {
  const pages = [
    makePage(1, [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]),
    makePage(2, [1, 1, 1, 1, 1, 1, 1, 1, 1, 1]),
  ]
  const { fetchPage, calls } = makeFetcher(pages)
  const { selected, fetchData } = usePagedStatusList({
    fetchPage,
    kindOf: (item) => (item.status === 1 ? 'success' : 'pending'),
  })
  selected.value = 'success'
  await fetchData({ pageNum: 1 })
  await fetchData({ pageNum: 2 })
  // 重置：又回到第 1 页
  await fetchData({ pageNum: 1 })
  assert.deepEqual(calls, [1, 2, 1])
})
