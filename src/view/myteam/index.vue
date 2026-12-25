<template>
  <div class="team">
    <!-- Team summary: members + total commission -->
    <section class="team__summary">
      <div class="team__summary-item">
        <span class="team__summary-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <circle cx="9" cy="8" r="3.2" stroke="currentColor" stroke-width="1.7" />
            <path
              d="M3.5 19c.5-3.6 2.5-5.5 5.9-5.5s5.4 1.9 5.9 5.5"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
            />
            <circle cx="17" cy="9" r="2.4" stroke="currentColor" stroke-width="1.7" />
            <path
              d="M16.2 13.6c2.8.1 4.5 1.6 4.8 4.4"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
            />
          </svg>
        </span>
        <span class="team__summary-label">{{ t('team.summary.members') }}</span>
        <strong class="team__summary-value">{{ team.all_team_count }}</strong>
      </div>
      <div class="team__summary-item">
        <span class="team__summary-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <ellipse cx="12" cy="7" rx="6" ry="3" stroke="currentColor" stroke-width="1.7" />
            <path
              d="M6 7v5c0 1.7 2.7 3 6 3s6-1.3 6-3V7M6 12v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"
              stroke="currentColor"
              stroke-width="1.7"
            />
          </svg>
        </span>
        <span class="team__summary-label">{{ t('team.summary.commission') }}</span>
        <strong class="team__summary-value">{{ formatMoney(team.all_team_income) }}</strong>
      </div>
    </section>

    <!-- Invite card: code + link + copy -->
    <WwCard class="team__invite" radius="xl">
      <div class="team__invite-head">
        <span class="team__invite-badge" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <circle cx="9.5" cy="8" r="3.2" stroke="currentColor" stroke-width="1.7" />
            <path
              d="M4 19c.5-3.6 2.5-5.5 5.9-5.5s5.4 1.9 5.9 5.5"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
            />
            <path
              d="M18 8v6M15 11h6"
              stroke="currentColor"
              stroke-width="1.7"
              stroke-linecap="round"
            />
          </svg>
        </span>
        <h2 class="team__invite-title">{{ t('team.invite.title') }}</h2>
      </div>

      <div class="team__invite-grid">
        <div class="team__invite-cell">
          <span>{{ t('team.invite.codeLabel') }}</span>
          <strong>{{ invitation || t('team.invite.codeFallback') }}</strong>
        </div>
        <div class="team__invite-cell team__invite-cell--link">
          <span>{{ t('team.invite.linkLabel') }}</span>
          <button type="button" :title="inviteLink" @click="copyLink">
            {{ inviteLinkDisplay || '—' }}
          </button>
        </div>
      </div>

      <WwPillButton block @click="copyLink">
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M10 14a4.2 4.2 0 0 0 6 0l3-3a4.24 4.24 0 0 0-6-6l-1.5 1.5"
            stroke="currentColor"
            stroke-width="1.9"
            stroke-linecap="round"
          />
          <path
            d="M14 10a4.2 4.2 0 0 0-6 0l-3 3a4.24 4.24 0 0 0 6 6l1.5-1.5"
            stroke="currentColor"
            stroke-width="1.9"
            stroke-linecap="round"
          />
        </svg>
        {{ t('team.invite.copyLink') }}
      </WwPillButton>

      <div class="team__invite-extra">
        <button type="button" @click="copyCode">{{ t('team.invite.copyCode') }}</button>
        <button type="button" @click="shareInvite">{{ t('team.invite.share') }}</button>
        <button type="button" :disabled="!invitation" @click="refreshInviteLink">
          {{ t('team.invite.refreshLink') }}
        </button>
      </div>
    </WwCard>

    <!-- Three referral levels -->
    <h2 class="team__section-title">{{ t('team.levels.title') }}</h2>
    <div class="team__levels">
      <article v-for="row in levelRows" :key="row.key" class="team__level">
        <span class="team__level-no">{{ row.level }}</span>
        <div class="team__level-body">
          <div class="team__level-rate">{{ formatRatePercent(row.rate) }}</div>
          <div class="team__level-meta">
            <span
              >{{ t('team.levels.members') }}<b>{{ row.count }}</b></span
            >
            <span
              >{{ t('team.levels.commission') }}<b>{{ formatMoney(row.income) }}</b></span
            >
          </div>
        </div>
      </article>
    </div>

    <!-- Team breakdown tabs (level 1/2/3) -->
    <h2 class="team__section-title">{{ t('team.breakdown.title') }}</h2>
    <nav class="team__breakdown" :aria-label="t('team.breakdown.title')">
      <button
        v-for="level in 3"
        :key="level"
        type="button"
        class="team__breakdown-tab"
        @click="router.push({ path: '/team/detail', query: { layer: String(level) } })"
      >
        {{ t('team.rates.levelName', { level }) }}
      </button>
    </nav>

    <!-- HOW DOES IT WORK?：三步 + 三级费率说明（费率用真实值插值） -->
    <WwCard class="team__how" radius="xl">
      <div class="team__how-kicker">{{ t('team.how.kicker') }}</div>
      <h2 class="team__how-title">{{ t('team.how.title') }}</h2>
      <p class="team__how-sub">{{ t('team.how.sub') }}</p>

      <div class="team__steps">
        <div v-for="step in steps" :key="step.key" class="team__step">
          <span class="team__step-num">{{ step.num }}</span>
          <img class="team__step-icon" :src="step.icon" alt="" aria-hidden="true" />
          <span class="team__step-text">{{ step.text }}</span>
        </div>
      </div>

      <ul class="team__rate-lines">
        <li v-for="line in rateLines" :key="line.key">{{ line.text }}</li>
      </ul>
    </WwCard>

    <!-- Network at a glance：Total referral credits + 2×2 数字卡 -->
    <h2 class="team__section-title">{{ t('team.glance.title') }}</h2>

    <WwCard class="team__credits" radius="xl">
      <div class="team__credits-kicker">{{ t('team.glance.credits') }}</div>
      <div class="team__credits-amount">{{ formatMoney(team.all_team_income) }}</div>
      <div class="team__credits-foot">
        <span>{{ t('team.glance.totalCredits') }}</span>
        <button type="button" class="team__details" @click="router.push('/team/detail')">
          {{ t('team.glance.details') }}
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="m9.5 6 6 6-6 6"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </button>
      </div>
    </WwCard>

    <div class="team__stats">
      <div v-for="stat in statCells" :key="stat.key" class="team__stat">
        <span class="team__stat-value">{{ stat.value }}</span>
        <span class="team__stat-label">{{ stat.label }}</span>
      </div>
    </div>

    <!-- 团队规则说明（classify=7）：内容为空则整段不渲染，不留空白卡 -->
    <WwCard v-if="rulesHtml" class="team__rules" radius="xl">
      <h2 class="team__rules-title">{{ rulesTitle || t('team.rules.title') }}</h2>
      <!-- 已过 sanitizeHtml()（§9-D1） -->
      <div class="ww-richtext" v-html="rulesHtml"></div>
    </WwCard>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import WwCard from '@/components/base/WwCard.vue'
import WwPillButton from '@/components/base/WwPillButton.vue'
import { assetUrl } from '@/utils/asset'
import { resolveBrandName } from '@/theme/skinContext'
import { formatMoney } from '@/utils/tenant'
import { copyText, sanitizeHtml } from '@/utils/utils'
import { RULE_TEAM } from '@/constants/ruleClassify'
import { getApiData, mapTeamInfo, queryMyTeam } from '@/api/myteam'
import { queryRuleDescription } from '@/api/mine'
import { formatRatePercent } from '@/utils/myteam'
import { useAppStore } from '@/stores/app'
import { useRevisitRefresh } from '@/composables/useRevisitRefresh'
import { useInviteShare } from '@/composables/useInviteShare'

/**
 * 团队页（Network tab，规划书 §4.4.9）。
 *
 * 区块：章节头 → 邀请卡（邀请码 + 链接 + 三级费率 + Share/Copy link）→
 * How referrals work（三步 + 费率说明）→ Network at a glance（佣金 + 数字卡）
 * → 团队规则富文本（有内容才渲染）。
 *
 * 刷新策略（§9-A5）：团队数字会员维度、切回必须新 → `useRevisitRefresh(loadTeam)`；
 * 规则说明后台配一次就不动 → 只留 `onMounted`（以及接口自带的 1 分钟缓存）。
 * 邀请码读 store 的 playerInfo（导航守卫保证 30 秒新鲜度），页面不再单独取。
 *
 * 邀请里程碑 / Active members / Network plan purchases 均无接口字段 → 整段省略
 * （§6.3），页面上不出现「编出来的数字」。
 */
const router = useRouter()
const { t } = useI18n()
const brandName = resolveBrandName()
const appStore = useAppStore()

const invitation = computed(() => appStore.playerInfo.invitation)
const { inviteLink, inviteLinkDisplay, refreshInviteLink } = useInviteShare(
  invitation,
  t('team.invite.refreshSuccess'),
)

// TODO-ASSET: 3D 图标全部是自制 SVG 占位，待替换为渲染图（清单见 doc/assets-pending.md）
const assets = {
  people: assetUrl('team/icon-people-3d.svg'),
  stack: assetUrl('products/icon-stack-3d.svg'),
  coins: assetUrl('team/icon-coins-3d.svg'),
}

/** 团队数字（queryMyTeam → mapTeamInfo），初次渲染先给 0。 */
const team = reactive(mapTeamInfo())

/** Reference-style level cards: rate + members + commission per layer. */
const levelRows = computed(() => [
  {
    key: 'l1',
    level: 1,
    rate: team.lv1_rate,
    count: team.task1_count,
    income: team.lv1_team_income,
  },
  {
    key: 'l2',
    level: 2,
    rate: team.lv2_rate,
    count: team.task2_count,
    income: team.lv2_team_income,
  },
  {
    key: 'l3',
    level: 3,
    rate: team.lv3_rate,
    count: team.task3_count,
    income: team.lv3_team_income,
  },
])

const steps = computed(() => [
  { key: 's1', num: '01', icon: assets.people, text: t('team.how.step1') },
  { key: 's2', num: '02', icon: assets.stack, text: t('team.how.step2') },
  { key: 's3', num: '03', icon: assets.coins, text: t('team.how.step3') },
])

const rateLines = computed(() => [
  { key: 'r1', text: t('team.how.rate1', { rate: formatRatePercent(team.lv1_rate) }) },
  { key: 'r2', text: t('team.how.rate2', { rate: formatRatePercent(team.lv2_rate) }) },
  { key: 'r3', text: t('team.how.rate3', { rate: formatRatePercent(team.lv3_rate) }) },
])

const statCells = computed(() => [
  { key: 'total', value: team.all_team_count, label: t('team.glance.totalMembers') },
  { key: 'l1', value: team.task1_count, label: t('team.glance.level1') },
  { key: 'l2', value: team.task2_count, label: t('team.glance.level2') },
  { key: 'l3', value: team.task3_count, label: t('team.glance.level3') },
])

/** 团队数字：下级一充值就会变，切回这一页要重新取（失败保留旧数字）。 */
const loadTeam = async () => {
  try {
    const res = await queryMyTeam()
    const data = getApiData(res)
    if (data) Object.assign(team, mapTeamInfo(data))
  } catch {
    /* 拦截器已提示；保留已显示的数字 */
  }
}

/** 团队规则说明（classify=7，1 分钟缓存）：空内容整段不渲染。 */
const rulesTitle = ref('')
const rulesHtml = ref('')
const loadRules = async () => {
  try {
    const res = await queryRuleDescription(RULE_TEAM)
    const data = getApiData(res)
    if (data?.title) rulesTitle.value = String(data.title)
    if (data?.content) rulesHtml.value = sanitizeHtml(data.content)
  } catch {
    /* 拦截器已提示；没有内容就没有这一段 */
  }
}

const copyCode = () => copyText(invitation.value, t('team.invite.copied'))
const copyLink = () => copyText(inviteLink.value, t('team.invite.linkCopied'))

/**
 * 分享邀请链接：支持 Web Share 的环境用系统分享面板，其余回落复制链接。
 * 会员主动取消分享（AbortError）时不回落复制 —— 那会让人以为分享成功了。
 */
const shareInvite = async () => {
  if (!inviteLink.value) return
  if (navigator.share) {
    try {
      await navigator.share({
        title: brandName,
        text: t('team.invite.shareText', { code: invitation.value, brand: brandName }),
        url: inviteLink.value,
      })
      return
    } catch (err) {
      if (err?.name === 'AbortError') return
      /* 其他失败：回落到复制 */
    }
  }
  await copyLink()
}

onMounted(() => {
  void loadTeam()
  void loadRules()
})

// 切回这一页只重取团队数字，规则说明是静态的（复制 java01-vue 的成熟做法）。
useRevisitRefresh(loadTeam)
</script>

<style scoped lang="scss">
.team {
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-height: 100vh;
  padding: 18px var(--page-pad) calc(96px + env(safe-area-inset-bottom, 0px));
}

.team__head-icon {
  width: 66px;
  height: 66px;
  object-fit: contain;
}

/* ---- Summary card ---- */
.team__summary {
  display: grid;
  grid-template-columns: 1fr 1fr;
  overflow: hidden;
  border-radius: 16px;
  background: var(--color-primary);
  box-shadow: var(--titanium-shadow);
  color: var(--color-primary-foreground);
}

.team__summary-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  padding: 16px 10px;
  text-align: center;
}

.team__summary-item + .team__summary-item {
  border-left: 1px solid rgba(255, 255, 255, 0.16);
}

.team__summary-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border: 1px solid rgba(255, 255, 255, 0.7);
  border-radius: 50%;

  svg {
    width: 21px;
    height: 21px;
  }
}

.team__summary-label {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.92);
}

.team__summary-value {
  font-size: 20px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--brand-yellow);
}

/* ---- Invite card ---- */
.team__invite .ww-pill :deep(svg) {
  width: 18px;
  height: 18px;
}

.team__invite-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
}

.team__invite-badge {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: var(--color-accent-surface);
  color: var(--color-primary);

  svg {
    width: 22px;
    height: 22px;
  }
}

.team__invite-title {
  font-family: var(--font-display, var(--font-serif));
  font-size: 19px;
  font-weight: 700;
  color: var(--color-text);
}

.team__invite-grid {
  display: grid;
  grid-template-columns: 1fr 1.2fr;
  gap: 12px;
  margin-bottom: 14px;
}

.team__invite-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;

  span {
    font-size: 12px;
    color: var(--color-text-muted);
  }

  strong {
    font-size: 16px;
    font-weight: 600;
    color: var(--color-accent);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.team__invite-cell--link {
  border-left: 1px solid var(--color-divider);
  padding-left: 12px;

  button {
    overflow: hidden;
    font-size: 12px;
    color: var(--color-text-muted);
    text-align: left;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.team__invite-extra {
  display: flex;
  justify-content: center;
  gap: 14px;
  margin-top: 12px;
  font-size: 12px;
  color: var(--color-text-muted);

  button {
    color: var(--color-primary);
    font-weight: 600;
  }

  button:disabled {
    opacity: 0.45;
  }
}

/* ---- Level cards ---- */
.team__section-title {
  margin: 8px 0 0;
  font-family: var(--font-display, var(--font-serif));
  font-size: 20px;
  font-weight: 700;
  color: var(--color-primary);
}

.team__levels {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.team__level {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 14px;
  border: 1px solid var(--color-divider);
  border-radius: 12px;
  background: var(--color-card-bg);
  box-shadow: var(--titanium-shadow);
}

.team__level-no {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: var(--color-primary);
  color: var(--color-primary-foreground);
  font-size: 17px;
  font-weight: 700;
}

.team__level-body {
  flex: 1;
  min-width: 0;
}

.team__level-rate {
  font-family: var(--font-display, var(--font-serif));
  font-size: 20px;
  font-weight: 700;
  color: var(--brand-amber);
}

.team__level-meta {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  margin-top: 4px;
  font-size: 11px;
  color: var(--color-text-muted);

  span {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }

  b {
    font-size: 13px;
    font-weight: 600;
    color: var(--color-text);
  }
}

/* ---- Team breakdown ---- */
.team__breakdown {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  overflow: hidden;
  border: 1px solid var(--color-divider);
  border-radius: 10px;
  background: var(--color-card-bg);
  box-shadow: var(--titanium-shadow);
}

.team__breakdown-tab {
  height: 44px;
  font-size: 13px;
  font-weight: 600;
  color: var(--color-primary);
}

.team__breakdown-tab + .team__breakdown-tab {
  border-left: 1px solid var(--color-divider);
}

/* ---- How does it work ---- */
.team__how-kicker {
  @include mono-label;

  color: var(--color-text-muted);
}

.team__how-title {
  margin-top: 8px;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--color-text);
}

.team__how-sub {
  margin-top: 8px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--color-text-muted);
}

.team__steps {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin-top: 16px;
}

.team__step {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px 10px;
  border-radius: var(--radius-md);
  background: var(--titanium-2);
  border: 1px solid var(--titanium-edge);
}

.team__step-num {
  position: absolute;
  top: 10px;
  right: 10px;

  @include mono-label;

  color: var(--color-text-muted);
}

.team__step-icon {
  width: 40px;
  height: 40px;
  object-fit: contain;
}

.team__step-text {
  font-size: 12px;
  line-height: 1.45;
  color: var(--color-text);
}

.team__rate-lines {
  margin-top: 14px;
  padding-left: 18px;
  list-style: disc;
  font-size: 13px;
  line-height: 1.6;
  color: var(--color-text-muted);
}

/* ---- Network at a glance ---- */
.team__section-title {
  margin-top: 6px;
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--color-text);
}

.team__credits {
  position: relative;
  overflow: hidden;
}

.team__credits-kicker {
  @include mono-label;

  color: var(--color-text-muted);
}

.team__credits-amount {
  margin-top: 8px;
  font-size: 40px;
  font-weight: 600;
  line-height: 1.05;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  color: var(--color-text);
}

.team__credits-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-top: 10px;
  font-size: 13px;
  color: var(--color-text-muted);
}

.team__details {
  display: flex;
  align-items: center;
  gap: 2px;
  min-height: 44px;
  font-size: 13px;
  font-weight: 600;
  color: var(--color-text);

  svg {
    width: 16px;
    height: 16px;
  }
}

.team__stats {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.team__stat {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 16px;
  border-radius: var(--radius-lg);
  background: var(--color-card-bg);
  border: 1px solid var(--titanium-edge);
  box-shadow: var(--titanium-shadow);
}

.team__stat-value {
  font-size: 26px;
  font-weight: 700;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
  color: var(--color-text);
}

.team__stat-label {
  font-size: 12.5px;
  color: var(--color-text-muted);
}

/* ---- 团队规则 ---- */
.team__rules-title {
  margin-bottom: 10px;
  font-size: 17px;
  font-weight: 600;
  color: var(--color-text);
}
</style>
