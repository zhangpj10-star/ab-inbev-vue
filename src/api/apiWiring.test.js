import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import test from 'node:test'

/**
 * 接线守卫：站点级接口挂 1 分钟缓存、会员维度接口一律不挂（规划书 §9-A2/A3）。
 *
 * 这件事在 M2 里靠自律：`contentCache` 传没传编译期看不出来，传错了也不会报错，
 * 表现只有两种——「运营改了 banner 一分钟不生效」或「余额串了别人的数字」，
 * 两种都要等线上反馈。这里把自律变成断言：**每个接口调用要么在缓存白名单里，
 * 要么在只读白名单里，没有第三种结局**。
 *
 * 做法是读 api 模块的**源文本**（不是 import 进来跑）：这些模块 import 了
 * axios（在 import 环里），`node --test` 直接 import 不进来；而我们要钉的恰好
 * 就是源文本里的调用形态（第三个参数传没传 `contentCache`）。
 *
 * 判据「这个调用带缓存标记」= 该调用的参数部分出现 `contentCache` 或
 * `cacheTime`。参数部分用括号配平扫出来（api 模块的参数里没有带括号的字符串，
 * 不需要处理引号转义）。
 */

/** 站点级内容接口：允许（且必须）挂 1 分钟缓存 */
const CACHED_APIS = [
  '/app/getProductList',
  '/app/queryBannerInfo',
  '/app/queryRuleDescription',
  '/app/getCustomerServiceList',
  '/app/getHomePageCustomerService',
]

/** 会员维度与其他接口：禁止挂缓存（余额/订单/团队/充值/提现/钱包…） */
const UNCACHED_APIS = [
  '/playerLogin',
  '/playerRegister',
  '/app/getPlayerInfo',
  '/app/getClientIp',
  '/app/purchaseProduct',
  '/app/queryMyProduct',
  '/app/queryMyTeam',
  '/app/queryMyTeamDetail',
  '/app/createPromoShortLink',
  '/app/getRechargeConfig',
  '/app/rechargeOrder',
  '/app/queryRechargeOrderList',
  '/app/queryRechargeSupplementOrderList',
  '/app/rechargeOrderApply',
  '/app/queryRechargeApplyOrderList',
  '/app/uploadImage',
  '/app/getWithdrawConfig',
  '/app/queryWithdrawOrderList',
  '/app/withdrawOrder',
  '/app/queryPlayerWalletList',
  '/app/getBankCodeList',
  '/app/addPlayerWallet',
  '/app/queryPlayerChangeList',
  '/app/getSignBonusDetail',
  '/app/receiveSignBonus',
  '/app/getInviteLevelList',
  '/app/getDailySalaryInfo',
  '/app/claimDailySalary',
  '/app/getDailySalaryDetailList',
  '/app/receiveRedPacket',
]

const apiDir = fileURLToPath(new URL('.', import.meta.url))

const apiFiles = () =>
  readdirSync(apiDir)
    .filter((name) => name.endsWith('.js') && !name.endsWith('.test.js'))
    .sort()

/**
 * 扫出一个源文件里所有 `get('…')` / `post('…')` 调用及各自的参数文本。
 *
 * @param {string} source 文件源文本
 * @param {string} file 文件名（报错信息用）
 * @returns {Array<{url: string, args: string, file: string}>}
 */
const findApiCalls = (source, file) => {
  const calls = []
  const re = /\b(get|post|put|patch|del)\(\s*'(\/[^']+)'/g
  let match
  while ((match = re.exec(source)) !== null) {
    // 从 URL 字符串往前找调用自身的 `(`（跳过方法名与空白），再向后配平到 `)`。
    const openAt = source.lastIndexOf('(', match.index + match[0].length)
    let depth = 0
    let endAt = openAt
    for (let i = openAt; i < source.length; i += 1) {
      const ch = source[i]
      if (ch === '(') depth += 1
      else if (ch === ')') {
        depth -= 1
        if (depth === 0) {
          endAt = i
          break
        }
      }
    }
    calls.push({ url: match[2], args: source.slice(openAt + 1, endAt), file })
  }
  return calls
}

const allCalls = () =>
  apiFiles().flatMap((file) => findApiCalls(readFileSync(path.join(apiDir, file), 'utf8'), file))

const hasCacheMarker = (call) => /\bcontentCache\b|\bcacheTime\b/.test(call.args)

test('站点级内容接口全部挂 contentCache（五个，一个不能少）', () => {
  const calls = allCalls()
  for (const url of CACHED_APIS) {
    const hits = calls.filter((call) => call.url === url)
    assert.ok(hits.length > 0, `${url} 没有出现在任何 api 模块里——白名单过期了还是接口没了？`)
    for (const hit of hits) {
      assert.ok(
        hasCacheMarker(hit),
        `${hit.file} 的 ${url} 没有挂 contentCache（站点级内容必须 1 分钟缓存）`,
      )
    }
  }
})

test('会员维度接口一律不挂缓存', () => {
  const calls = allCalls()
  for (const url of UNCACHED_APIS) {
    const hits = calls.filter((call) => call.url === url)
    assert.ok(hits.length > 0, `${url} 没有出现在任何 api 模块里——白名单过期了还是接口没了？`)
    for (const hit of hits) {
      assert.ok(
        !hasCacheMarker(hit),
        `${hit.file} 的 ${url} 挂了缓存标记（会员维度接口缓存键里没有会员身份，挂上去就是串数据）`,
      )
    }
  }
})

test('不允许出现未分类的接口（新增接口必须显式选择挂不挂缓存）', () => {
  const classified = new Set([...CACHED_APIS, ...UNCACHED_APIS])
  const unknown = [...new Set(allCalls().map((call) => call.url))].filter(
    (url) => !classified.has(url),
  )
  assert.deepEqual(
    unknown,
    [],
    `发现未分类的接口调用：${unknown.join(', ')}。站点级静态内容加进 CACHED_APIS，其余加进 UNCACHED_APIS。`,
  )
})

test('缓存标记只出现在站点级接口上（没有第五个以外的漏网之鱼）', () => {
  const cachedUrls = new Set()
  for (const call of allCalls()) {
    if (hasCacheMarker(call)) cachedUrls.add(call.url)
  }
  assert.deepEqual(
    [...cachedUrls].sort(),
    [...CACHED_APIS].sort(),
    '只有这五个站点级内容接口允许挂缓存（规划书 §5.7）',
  )
})
