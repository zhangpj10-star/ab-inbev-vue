<template>
  <van-pull-refresh
    v-model="refreshing"
    class="ww-rll"
    :pulling-text="t('common.list.pulling')"
    :loosing-text="t('common.list.loosing')"
    :success-text="t('common.list.refreshed')"
    @refresh="onRefresh"
  >
    <van-list
      v-model:loading="loading"
      :finished="finished"
      :finished-text="list.length ? t('common.list.finished') : ''"
      :loading-text="t('common.list.loading')"
      :immediate-check="immediateCheck"
      @load="onLoad"
    >
      <template v-if="renderItems.length">
        <slot v-for="item in renderItems" :item="item" :key="keyOf(item)" />
      </template>
      <!--
        过滤后为空、但底层列表有数据（如「我的产品」切到 Completed 而只加载了
        未完成的几单）：给一句提示。不留白 —— 会员会以为页面坏了。
        空态插画只属于「底层列表真空」那一种，两个含义不能混。
      -->
      <p v-else-if="ready && !loading && !refreshing && list.length" class="ww-rll__filtered">
        <slot name="filter-empty">{{ t('common.list.filterEmpty') }}</slot>
      </p>
      <slot v-else-if="ready && !loading && !refreshing && !list.length" name="empty" />
    </van-list>
  </van-pull-refresh>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

/**
 * 分页列表（规划书 §3.5）：`van-pull-refresh` + `van-list`，pageSize 10。
 *
 * 「加载更多」按 `Math.floor(list.length / pageSize) + 1` 递增 `pageNum`
 * （规划书 §9-C9：后端只认 pageNum/pageSize；lastId 只透传、服务端不读）。
 * 空态交给调用方的 `#empty` 插槽（全项目统一用 WwEmpty），不在这里内联；
 * 过滤后为空但底层有数据的场景用 `#filter-empty`（默认一句灰字提示）。
 *
 * `fetchData({pageNum, lastId, pageSize})` 返回 `{list, total}`；
 * 列表由调用方在 fetchData 里完成字段映射（映射细节各页不同）。
 *
 * `filter` 是**纯展示层过滤**（如「我的产品」的 Running/Completed 分段）：
 * 只影响渲染，不影响分页游标——加载了多少过滤多少（§4.4.7），继续下拉会
 * 继续加载下一页。过滤后为空但底层列表有数据时什么都不渲染（等下一页），
 * 只有底层列表真空时才走 `#empty`。
 */
const props = defineProps({
  /** `({pageNum, lastId, pageSize}) => Promise<{list}>` */
  fetchData: { type: Function, required: true },
  /** 每页条数；与后端 pagination.Normalize 的缺省值一致 */
  pageSize: { type: Number, default: 10 },
  /** 列表项的 key 字段 */
  itemKey: { type: String, default: 'id' },
  /** 是否在挂载时立即检查加载（内容不满一屏会继续取下一页） */
  immediateCheck: { type: Boolean, default: true },
  /** 展示层过滤函数（可选）；分页与结束判定仍按完整列表 */
  filter: { type: Function, default: null },
})

const { t } = useI18n()

const list = ref([])
const lastId = ref(0)
const loading = ref(false)
const refreshing = ref(false)
const finished = ref(false)
/** 第一页回来之前不显示空态，否则会先闪一下「空空如也」 */
const ready = ref(false)

const keyOf = (item) => item?.[props.itemKey] ?? item?.orderId ?? item?.id

/** 展示层过滤后的行（分页惰性由完整列表驱动，见组件注释）。 */
const renderItems = computed(() => (props.filter ? list.value.filter(props.filter) : list.value))

const applyResult = (items, reset) => {
  list.value = reset ? items : list.value.concat(items)
  ready.value = true

  const lastItem = items[items.length - 1]
  lastId.value = Number(lastItem?.id ?? lastItem?.orderId ?? 0)

  // 取回不足一页 = 到底了。注意：**不能用 total 判断**——服务端在部分页面上
  // total 不可靠（与 java01-vue 同口径）。
  finished.value = items.length < props.pageSize
}

const onLoad = async () => {
  if (refreshing.value || finished.value) {
    loading.value = false
    return
  }
  loading.value = true
  const pageNum = Math.floor(list.value.length / props.pageSize) + 1
  try {
    const result = await props.fetchData({
      pageNum,
      lastId: lastId.value,
      pageSize: props.pageSize,
    })
    const items = Array.isArray(result?.list) ? result.list : []
    applyResult(items, false)
  } catch {
    // 取数失败（拦截器已提示）：收尾并允许空态渲染，不要无限重试。
    ready.value = true
    finished.value = true
  } finally {
    loading.value = false
  }
}

const onRefresh = async () => {
  finished.value = false
  lastId.value = 0
  loading.value = true
  try {
    const result = await props.fetchData({ pageNum: 1, lastId: 0, pageSize: props.pageSize })
    const items = Array.isArray(result?.list) ? result.list : []
    applyResult(items, true)
  } catch {
    ready.value = true
    finished.value = true
  } finally {
    loading.value = false
    refreshing.value = false
  }
}

defineExpose({
  list,
  /** 供调用方（购买成功等场景）手动整表刷新 */
  refresh: onRefresh,
})
</script>

<style scoped lang="scss">
.ww-rll {
  min-height: 240px;
}

/* 过滤后为空（底层还有数据）时的提示：一行灰字，别留白 */
.ww-rll__filtered {
  padding: 28px 16px;
  text-align: center;
  font-size: 13px;
  color: var(--color-text-muted);
}
</style>
