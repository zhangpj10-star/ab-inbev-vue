<template>
  <div class="appeal">
    <div class="appeal__nav">
      <WwBackButton :label="t('common.back')" fallback="/recharge-history" />
    </div>

    <WwSectionHead
      :kicker="t('wallet.appeal.kicker')"
      :title="t('wallet.appeal.title')"
      :accent="t('wallet.appeal.accent')"
      :sub="t('wallet.appeal.sub')"
    />

    <div class="appeal__tabs">
      <WwSegment v-model="activeTab" :items="tabItems" />
    </div>

    <!-- Pending orders：只含未成功入账、还能申诉的单 -->
    <RefreshLoadList
      v-if="activeTab === 'pending'"
      ref="pendingList"
      class="appeal__list"
      :fetch-data="fetchSupplementOrders"
      item-key="orderId"
    >
      <template #default="{ item }">
        <article class="record">
          <div class="record__head">
            <span class="record__title">
              {{ item.typeName || t('wallet.history.topupFallback') }}
            </span>
            <WwChip size="sm" :tone="toneOf(item.orderStatus)">
              {{ statusText(item.orderStatus) }}
            </WwChip>
          </div>
          <div class="record__amount">{{ formatMoney(item.rechargeAmount) }}</div>
          <div class="record__meta">
            <span>{{ item.channelName }}</span>
            <span>{{ item.orderDate }}</span>
          </div>
          <div v-if="item.orderNo" class="record__order-no">{{ item.orderNo }}</div>
          <button type="button" class="record__action" @click="openAppeal(item)">
            {{ t('wallet.appeal.appealAction') }}
          </button>
        </article>
      </template>

      <template #empty>
        <WwEmpty tone="orange" :text="t('wallet.appeal.emptyPending')" />
      </template>
    </RefreshLoadList>

    <!-- My appeals：审核中 / 通过 / 拒绝 + 拒绝理由 -->
    <RefreshLoadList
      v-else
      ref="recordsList"
      class="appeal__list"
      :fetch-data="fetchAppeals"
      item-key="id"
    >
      <template #default="{ item }">
        <article class="record">
          <div class="record__head">
            <span class="record__title">
              {{ t('wallet.appeal.applyNo') }} {{ item.applyOrderNo }}
            </span>
            <WwChip size="sm" :tone="checkTone(item.checkStatus)">
              {{ checkText(item.checkStatus) }}
            </WwChip>
          </div>
          <div class="record__amount">{{ formatMoney(item.rechargeAmount) }}</div>
          <div class="record__meta">
            <span>{{ t('wallet.appeal.orderRef') }} {{ item.orderNo }}</span>
            <span>{{ item.createTime }}</span>
          </div>
          <div v-if="item.remark" class="record__remark">
            {{ t('wallet.appeal.remark') }}: {{ item.remark }}
          </div>
          <img
            v-if="item.applyProof"
            class="record__proof"
            :src="resolveUploadUrl(item.applyProof)"
            alt=""
            @click="previewProof(item.applyProof)"
          />
        </article>
      </template>

      <template #empty>
        <WwEmpty tone="teal" :text="t('wallet.appeal.emptyRecords')" />
      </template>
    </RefreshLoadList>

    <!-- 申诉弹层：订单摘要 + 凭证上传 + 提交 -->
    <van-popup
      v-model:show="dialogVisible"
      class="appeal__popup"
      position="bottom"
      round
      :style="{ overflow: 'hidden' }"
      @closed="resetForm"
    >
      <div class="appeal__popup-body">
        <h2 class="appeal__popup-title">{{ t('wallet.appeal.dialogTitle') }}</h2>

        <div class="appeal__popup-row">
          <span>{{ t('wallet.appeal.orderNo') }}</span>
          <strong>{{ target?.orderNo }}</strong>
        </div>
        <div class="appeal__popup-row">
          <span>{{ t('wallet.appeal.amount') }}</span>
          <strong>{{ formatMoney(target?.rechargeAmount ?? 0) }}</strong>
        </div>

        <div class="appeal__popup-label">{{ t('wallet.appeal.proof') }}</div>

        <!-- 上传凭证：FormData 明文（拦截器对 FormData 短路，§9-D3） -->
        <input
          ref="fileInput"
          class="appeal__file"
          type="file"
          accept="image/png,image/jpeg,image/gif,image/webp"
          @change="onFileChange"
        />
        <button
          v-if="!proofPath"
          type="button"
          class="appeal__drop"
          :disabled="uploading"
          @click="pickFile"
        >
          <span class="appeal__drop-plus" aria-hidden="true">+</span>
          <span class="appeal__drop-text">
            {{ uploading ? t('common.loading') : t('wallet.appeal.proofPick') }}
          </span>
        </button>
        <div v-else class="appeal__preview">
          <img class="appeal__preview-img" :src="resolveUploadUrl(proofPath)" alt="" />
          <button type="button" class="appeal__preview-remove" @click="clearProof">
            {{ t('common.remove') }}
          </button>
        </div>

        <p class="appeal__popup-hint">{{ t('wallet.appeal.proofHint') }}</p>

        <WwPillButton
          class="appeal__popup-submit"
          :loading="submitting"
          :disabled="!proofPath || uploading"
          @click="submitAppeal"
        >
          {{ t('wallet.appeal.submit') }}
        </WwPillButton>
      </div>
    </van-popup>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { showImagePreview, showToast } from 'vant'
import WwBackButton from '@/components/base/WwBackButton.vue'
import WwSectionHead from '@/components/base/WwSectionHead.vue'
import WwChip from '@/components/base/WwChip.vue'
import WwEmpty from '@/components/base/WwEmpty.vue'
import WwSegment from '@/components/base/WwSegment.vue'
import WwPillButton from '@/components/base/WwPillButton.vue'
import RefreshLoadList from '@/components/base/RefreshLoadList.vue'
import { formatMoney } from '@/utils/tenant'
import { resolveUploadUrl } from '@/utils/imageUrl'
import {
  getApiData,
  isApiSuccess,
  mapRechargeApply,
  mapRechargeOrder,
  queryRechargeApplyOrderList,
  queryRechargeSupplementOrderList,
  rechargeOrderApply,
  rechargeOrderStatusKind,
  uploadImage,
} from '@/api/recharge'

/**
 * 充值申诉（补单，规划书 §4.4.15）。
 *
 * - 两个列表：可申诉订单（只含未成功入账）× 我的申诉记录（0/1/2）；
 * - `?orderId=` 直达时在**已加载**的列表里查找并自动打开弹层，
 *   找不到就停在列表，不做全量扫描；
 * - 上传走 `uploadImage`（multipart，FormData 跳过请求加密——既有行为，
 *   不得破坏）；上传前校验类型与大小（≤5MB），失败保留表单内容；
 * - 提交成功不臆造余额变化（申诉结果由运营审核，通过与否都不是前端能算的），
 *   只刷新两个列表 + toast。
 */
const route = useRoute()
const router = useRouter()
const { t } = useI18n()

const MAX_PROOF_BYTES = 5 * 1024 * 1024
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']

const tabItems = computed(() => [
  { key: 'pending', label: t('wallet.appeal.tabPending') },
  { key: 'records', label: t('wallet.appeal.tabRecords') },
])

const activeTab = ref('pending')
const pendingList = ref(null)
const recordsList = ref(null)

const dialogVisible = ref(false)
const target = ref(null)
const proofPath = ref('')
const uploading = ref(false)
const submitting = ref(false)
const fileInput = ref(null)
/** 深链 `?orderId=` 只消费一次（提交后清掉参数，刷新不再弹）。 */
const deepLinkHandled = ref(false)

const kindOf = (orderStatus) => rechargeOrderStatusKind(orderStatus)

const statusText = (orderStatus) => {
  const kind = kindOf(orderStatus)
  if (kind === 'success') return t('wallet.history.statusCompleted')
  if (kind === 'failed') return t('wallet.history.statusFailed')
  return t('wallet.history.statusPending')
}

const toneOf = (orderStatus) => {
  const kind = kindOf(orderStatus)
  if (kind === 'success') return 'success'
  if (kind === 'failed') return 'danger'
  return 'warning'
}

const checkText = (status) => t(`wallet.appeal.check${Number(status) || 0}`)

const checkTone = (status) => {
  const n = Number(status)
  if (n === 1) return 'success'
  if (n === 2) return 'danger'
  return 'warning'
}

const previewProof = (path) => {
  const url = resolveUploadUrl(path)
  if (url) showImagePreview([url])
}

const openAppeal = (item) => {
  target.value = item
  dialogVisible.value = true
}

const resetForm = () => {
  target.value = null
  proofPath.value = ''
  if (fileInput.value) fileInput.value.value = ''
}

const pickFile = () => {
  fileInput.value?.click()
}

const clearProof = () => {
  proofPath.value = ''
  if (fileInput.value) fileInput.value.value = ''
}

/** 上传前校验类型与大小；上传失败保留表单里其他内容不丢。 */
const onFileChange = async (event) => {
  const file = event?.target?.files?.[0]
  if (!file) return
  if (!ALLOWED_TYPES.includes(file.type) || file.size > MAX_PROOF_BYTES) {
    showToast(t('wallet.appeal.uploadFailed'))
    if (fileInput.value) fileInput.value.value = ''
    return
  }
  uploading.value = true
  try {
    const res = await uploadImage(file, 'recharge')
    const data = getApiData(res)
    if (!isApiSuccess(res) || !data?.imageUrl) {
      showToast(t('wallet.appeal.uploadFailed'))
      return
    }
    proofPath.value = data.imageUrl
    showToast(t('wallet.appeal.uploadSuccess'))
  } catch {
    showToast(t('wallet.appeal.uploadFailed'))
  } finally {
    uploading.value = false
    if (fileInput.value) fileInput.value.value = ''
  }
}

const submitAppeal = async () => {
  if (!target.value || submitting.value) return
  if (!proofPath.value) {
    showToast(t('wallet.appeal.proofRequired'))
    return
  }
  submitting.value = true
  try {
    const res = await rechargeOrderApply(target.value.orderId, proofPath.value)
    // 业务错误已由拦截器 toast；失败时保留表单，会员可换图重提。
    if (!isApiSuccess(res)) return
    showToast(t('wallet.appeal.submitted'))
    dialogVisible.value = false
    // 消费掉深链参数，刷新后不再自动弹同一个单
    if (route.query.orderId) router.replace({ path: route.path })
    pendingList.value?.refresh?.()
    recordsList.value?.refresh?.()
  } finally {
    submitting.value = false
  }
}

const fetchSupplementOrders = async ({ pageNum, pageSize }) => {
  const res = await queryRechargeSupplementOrderList({ pageNum, pageSize })
  const data = getApiData(res, { list: [] })
  const rows = (data?.list ?? []).map(mapRechargeOrder)

  // 从充值记录页带 ?orderId= 直达：只在已加载的这页里找（不做全量扫描）
  const queried = route.query.orderId
  if (queried && !deepLinkHandled.value) {
    const match = rows.find((row) => String(row.orderId) === String(queried))
    if (match) {
      deepLinkHandled.value = true
      openAppeal(match)
    }
  }
  return { list: rows }
}

const fetchAppeals = async ({ pageNum, pageSize }) => {
  const res = await queryRechargeApplyOrderList({ pageNum, pageSize })
  const data = getApiData(res, { list: [] })
  return { list: (data?.list ?? []).map(mapRechargeApply) }
}
</script>

<style scoped lang="scss">
.appeal {
  min-height: 100vh;
  padding: 0 var(--page-pad) calc(96px + env(safe-area-inset-bottom, 0px));
}

.appeal__nav {
  padding: 16px 0 8px;
}

.appeal__tabs {
  margin-top: 18px;
}

.appeal__list {
  margin-top: 14px;
}

/* ---- 记录卡 ---- */
.record {
  padding: 16px;
  border-radius: var(--radius-lg);
  background: var(--color-card-bg);
  border: 1px solid var(--titanium-edge);
  box-shadow: var(--titanium-shadow);

  & + & {
    margin-top: 12px;
  }
}

.record__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.record__title {
  flex: 1;
  min-width: 0;
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text);

  @include ellipsis;
}

.record__amount {
  margin-top: 10px;
  font-size: 22px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--color-text);
}

.record__meta {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  margin-top: 8px;
  font-size: 12px;
  color: var(--color-text-muted);

  span {
    @include ellipsis;
  }
}

.record__order-no {
  margin-top: 6px;

  @include mono-label;

  color: var(--color-text-muted);
  text-transform: none;
  letter-spacing: 0.02em;
  word-break: break-all;
}

.record__remark {
  margin-top: 8px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--color-status-failed);
}

.record__proof {
  display: block;
  width: 88px;
  height: 88px;
  margin-top: 10px;
  border-radius: var(--radius-sm);
  object-fit: cover;
  border: 1px solid var(--titanium-edge);
}

.record__action {
  margin-top: 12px;
  height: 34px;
  padding: 0 18px;
  border-radius: var(--radius-full);
  background: var(--color-primary);
  color: var(--color-primary-foreground);
  font-size: 13px;
  font-weight: 600;
}

/* ---- 弹层 ---- */
.appeal__popup {
  /* 不用 transform 居中：与 vant popup 的滑入动画抢 transform 会把动画卡死
     （class 停在 enter-from）。定 left/right 与底部粘性条同款。 */
  left: max(0px, calc((100vw - var(--content-max)) / 2));
  right: max(0px, calc((100vw - var(--content-max)) / 2));
  width: auto;
}

.appeal__popup-body {
  padding: 22px var(--page-pad) calc(18px + env(safe-area-inset-bottom, 0px));
}

.appeal__popup-title {
  font-family: var(--font-serif);
  font-size: 26px;
  font-weight: 400;
  text-align: center;
  color: var(--color-text);
}

.appeal__popup-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-top: 14px;
  font-size: 13px;

  span {
    color: var(--color-text-muted);
  }

  strong {
    font-weight: 600;
    color: var(--color-text);
    word-break: break-all;
    text-align: right;
  }
}

.appeal__popup-label {
  margin-top: 18px;
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text);
}

.appeal__file {
  display: none;
}

.appeal__drop {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 100%;
  margin-top: 10px;
  padding: 22px;
  border-radius: var(--radius-md);
  border: 1.5px dashed var(--ink-200);
  color: var(--color-text-muted);
}

.appeal__drop-plus {
  font-size: 26px;
  line-height: 1;
  color: var(--color-accent);
}

.appeal__drop-text {
  font-size: 13px;
}

.appeal__preview {
  position: relative;
  width: 96px;
  height: 96px;
  margin-top: 10px;
}

.appeal__preview-img {
  width: 100%;
  height: 100%;
  border-radius: var(--radius-sm);
  object-fit: cover;
  border: 1px solid var(--titanium-edge);
}

.appeal__preview-remove {
  position: absolute;
  top: -8px;
  right: -8px;
  height: 26px;
  padding: 0 10px;
  border-radius: var(--radius-full);
  background: var(--color-primary);
  color: var(--color-primary-foreground);
  font-size: 11px;
  font-weight: 600;
}

.appeal__popup-hint {
  margin-top: 10px;
  font-size: 12px;
  line-height: 1.5;
  color: var(--color-text-muted);
}

.appeal__popup-submit {
  margin-top: 18px;
}
</style>
