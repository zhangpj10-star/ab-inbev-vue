import { onUnmounted, ref } from 'vue'

const DEFAULT_WAIT = 1000

/**
 * 提交防抖：`wait` 毫秒内的多次触发只执行第一次（leading 模式）。
 *
 * 自实现（不引 lodash/debounce，见规划书 §7.1 依赖取舍）：行为与
 * java01-vue 的 useSubmitGuard 一致 —— 防双点、执行期间 `submitting` 为 true，
 * 组件卸载时取消未执行的调用。
 *
 * @param {() => Promise<void>|void} task 提交动作
 * @param {number} [wait] 防抖窗口（毫秒）
 * @returns {{submitting: import('vue').Ref<boolean>, submit: () => void}}
 */
export function useSubmitGuard(task, wait = DEFAULT_WAIT) {
  const submitting = ref(false)
  let lastRunAt = 0
  let disposed = false

  /** 已触发过一次的窗口内直接忽略；否则置 loading 执行任务。 */
  const submit = async () => {
    if (disposed || submitting.value) return
    const now = Date.now()
    if (now - lastRunAt < wait) return
    lastRunAt = now

    submitting.value = true
    try {
      await task()
    } finally {
      submitting.value = false
    }
  }

  onUnmounted(() => {
    disposed = true
  })

  return { submitting, submit }
}
