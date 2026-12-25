/**
 * 站点运行时配置的取舍规则。
 *
 * 时区、货币、区号、皮肤、logo 都存在后端的 site 行上，控制台能改，启动时由
 * syncSiteConfig 取回来。这份规则决定其中哪些**真的算配了**——让一份构建服务
 * 多个站点，而不是每个国家配色组合编译一次（build:prod:nigeria:redblack 那种）。
 *
 * ## 为什么不做成部署时替换
 *
 * 部署时替换（像 %VITE_APP_NAME% 那样）只是把「重新编译」换成「重新部署」：
 * 改一个货币符号仍要发一次 Pages。运行时取，改完刷新就生效。
 *
 * ## 列默认值当作「没配」
 *
 * site 的这几列都有 DEFAULT（USD / $ / +1 / UTC / default），建站时不填就是它们。
 * 而线上 81 个站里 37 个货币还停在 USD、29 个时区还停在 UTC——这些站的 H5 现在
 * 显示的是皮肤自带的 ₦、+234、Africa/Lagos。无条件信站点行，它们会当场从 ₦ 变成 $。
 *
 * 所以按字段判断：等于列默认就当作没配，回落到皮肤的租户配置。这和皮肤本身的
 * 处理完全同形（skin === 'default' 也是「没配」）。
 *
 * 代价是「真的就是美元 / 真的就是 UTC」的站没法明确表达，只能靠皮肤兜底。等站点
 * 行都填全了可以把这层回落去掉——那天把这段注释一起删掉。
 *
 * 这个模块刻意不 import 任何东西，也不碰 localStorage：规则要能被 `node --test`
 * 直接跑，不必为一段纯判断引入一整套前端测试工具链。读写在 ./siteConfig。
 */

/**
 * site 表这几列的默认值，等同于「建站时没填」。
 *
 * 必须和迁移里的 DEFAULT 一致（00006 起，logo_image 见 00050）。对不上的后果是
 * 静默的：要么该回落的没回落，要么该生效的被当成没配。
 */
export const COLUMN_DEFAULTS = {
  currencyCode: 'USD',
  currencySymbol: '$',
  dialCode: '+1',
  timezone: 'UTC',
  skin: 'default',
  logoImage: '',
}

/** 一个字符串字段算不算「站点真的配了」。 */
export function configured(config, key) {
  const value = config?.[key]
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  return trimmed !== '' && trimmed !== COLUMN_DEFAULTS[key]
}

/**
 * 站点对皮肤租户配置的覆盖项，只含真的配了的字段。
 *
 * currencyDecimals / currencySpace 跟着 currencySymbol 走，不单独判断：
 * currencySpace 的列默认是 true，布尔区分不出「没配」和「配成了 true」，
 * 而没有货币符号时这两项本来也没有意义。
 */
export function siteTenantOverrides(config) {
  if (!config) return {}
  const out = {}
  if (configured(config, 'dialCode')) out.dialCode = config.dialCode.trim()
  if (configured(config, 'timezone')) out.timezone = config.timezone.trim()
  if (configured(config, 'currencySymbol')) {
    out.currencySymbol = config.currencySymbol.trim()
    if (configured(config, 'currencyCode')) out.currencyCode = config.currencyCode.trim()
    if (typeof config.currencySpace === 'boolean') out.currencySpace = config.currencySpace
    if (Number.isFinite(config.currencyDecimals)) out.currencyDecimals = config.currencyDecimals
  }
  return out
}

/** 站点配置的 logo 相对路径；没配返回空串，由调用方回落到皮肤自带的。 */
export function siteLogoPath(config) {
  return configured(config, 'logoImage') ? config.logoImage.trim() : ''
}

/**
 * 邀请码的规则：位数、字符集、大小写。
 *
 * 后端按站点生成（site 表那三列，见迁移 00055），这里只是把它变成注册页能用的
 * 形态：输入框的 maxlength 和输入过滤。
 *
 * 以前两边各写死一个 6 —— 后端固定 6 位、H5 的输入框固定 `maxlength="6"`。
 * 改任何一边另一边就断：粘一个更长的码进注册页只留前 6 位，然后报「邀请码无效」，
 * 而运营看不出和长度有任何关系。
 *
 * 配置取不到时回落到老行为（6 位、数字加大写字母）：注册是会员唯一的入口，
 * 不能因为一次配置请求失败就谁都注册不了。
 */
export const INVITE_CODE_FALLBACK = {
  length: 6,
  charset: 'alnum',
  case: 'upper',
}

const INVITE_CHARSETS = ['digits', 'letters', 'alnum']
const INVITE_CASES = ['upper', 'lower', 'mixed']

// 和后端的 CHECK（00055）一致：上限跟着 sys_player.invite_code 的列宽。
const INVITE_MIN_LENGTH = 4
const INVITE_MAX_LENGTH = 12

export function inviteCodeRule(config) {
  const rule = { ...INVITE_CODE_FALLBACK }
  if (!config) return rule
  if (INVITE_CHARSETS.includes(config.inviteCodeCharset)) {
    rule.charset = config.inviteCodeCharset
  }
  if (INVITE_CASES.includes(config.inviteCodeCase)) {
    rule.case = config.inviteCodeCase
  }
  const n = Number(config.inviteCodeLength)
  if (Number.isInteger(n) && n >= INVITE_MIN_LENGTH && n <= INVITE_MAX_LENGTH) {
    rule.length = n
  }
  return rule
}

/**
 * 输入过滤用的正则字符类。
 *
 * 注册页据此把不合法的字符挡在输入之外 —— 运营配了纯数字，会员却能打进字母、
 * 提交时才被拒，那种反馈来得太晚。纯数字忽略大小写：数字没有大小写。
 */
export function inviteCodeCharClass(rule = INVITE_CODE_FALLBACK) {
  const letters = rule.case === 'lower' ? 'a-z' : rule.case === 'mixed' ? 'A-Za-z' : 'A-Z'
  if (rule.charset === 'digits') return '0-9'
  if (rule.charset === 'letters') return letters
  return `${letters}0-9`
}

/** 按规则清掉不合法的字符并截到位数上限。 */
export function sanitizeInviteCode(value, rule = INVITE_CODE_FALLBACK) {
  const cls = inviteCodeCharClass(rule)
  const kept = String(value ?? '').replace(new RegExp(`[^${cls}]`, 'g'), '')
  return kept.slice(0, rule.length)
}

/**
 * 只接受“清洗后与原文完全一致”且长度合法的邀请码。
 *
 * sanitizeInviteCode 会过滤非法字符并按位数截断；如果清洗改变了原文，
 * 说明这个码按当前站点规则不可用，不能只读预填（否则会员改不了、
 * 提交又必定失败）。前后空白先 trim，不算改变。
 *
 * 长度只卡后端统一的最小值（inviteMinLength = 4），不要求等于 rule.length：
 * 站点规则调整后，数据库里已有的旧长码/旧短码后端仍按精确字符串查找。
 *
 * @param {string} value 原始邀请码（路径参数、`?c=` 或 localStorage）
 * @param {object} [rule] 站点邀请码规则
 * @returns {string} 可安全预填/提交的码；空串表示应回落到手输
 */
export function acceptInviteCode(value, rule = INVITE_CODE_FALLBACK) {
  const raw = String(value ?? '').trim()
  const cleaned = sanitizeInviteCode(raw, rule)
  return cleaned && cleaned.length >= INVITE_MIN_LENGTH && cleaned === raw ? cleaned : ''
}

/**
 * 按优先级挑选第一个可用的邀请码。
 *
 * 顺序固定为：路径参数（/c/<code>/reg）→ 老链接 ?c= → localStorage。
 * 前面来源被清洗/截断/太短时继续尝试下一个，不会用一个残码覆盖后面的有效码。
 *
 * @param {Array<string>} candidates 按优先级排列的候选码
 * @param {object} [rule] 站点邀请码规则
 * @returns {string} 第一个完全合法且未被清洗改动的码；都不可用返回空串
 */
export function pickInviteCode(candidates, rule = INVITE_CODE_FALLBACK) {
  if (!Array.isArray(candidates)) return ''
  for (const value of candidates) {
    const code = acceptInviteCode(value, rule)
    if (code) return code
  }
  return ''
}

/**
 * 银行卡号的位数规则。
 *
 * 各国家的银行账号长度不同（安哥拉/莫桑比克常见 21 位，尼日利亚 NUBAN 是 10
 * 位），规则存在 site 行上（迁移 00062），随 /app/getSiteConfig 下发。绑卡输入框
 * 的长度限制、输入过滤和提现前的校验都按它来，不能在 H5 里写死一个 21——写死了
 * 一个国家，其他国家就绑不上卡。
 *
 * 配置取不到时回落到 6–21：与迁移的列默认值一致，现有卡号（10 位、手机号）不会
 * 被误伤，也不至于因为一次配置请求失败就让全站绑不了卡、提不了现。
 */
export const BANK_ACCOUNT_FALLBACK = {
  minLength: 6,
  maxLength: 21,
}

// 和后端 CHECK（00062 + 00066）一致：上限 128（PIX 随机码 UUID 36 位、邮箱键
// 常见到 40+；VARCHAR(200) 之内留余量），下限 1 表示不限下限。
const BANK_ACCOUNT_MIN_ALLOWED = 1
const BANK_ACCOUNT_MAX_ALLOWED = 128

/** 从站点配置取银行卡号规则；缺失或非法时回落默认范围。 */
export function bankAccountRule(config) {
  const rule = { ...BANK_ACCOUNT_FALLBACK }
  if (!config) return rule
  const min = Number(config.bankAccountMinLength)
  const max = Number(config.bankAccountMaxLength)
  if (
    Number.isInteger(min) &&
    Number.isInteger(max) &&
    min >= BANK_ACCOUNT_MIN_ALLOWED &&
    max <= BANK_ACCOUNT_MAX_ALLOWED &&
    min <= max
  ) {
    rule.minLength = min
    rule.maxLength = max
  }
  return rule
}

/**
 * 每名会员最多可绑的收款账户数（几张开到头）。
 *
 * 上限存在 site 行上（迁移 00069，max_bank_cards，默认 1），随 /app/getSiteConfig
 * 下发。「我的银行卡」页据此决定要不要继续展示「添加银行卡」入口：达到上限时不
 * 再展示（后端超限也会回 1020，这边只是把入口收掉）。
 *
 * 配置取不到或非法时回落到 1 张（老行为）：绑卡是会员必经之路，不能因为一次配置
 * 请求失败就让全站绑不了卡（回落成 0 等于反向放开上限，更糟）。与后端 CHECK
 * （00069 的 `>= 1`）同口径。
 */
export const BANK_CARD_LIMIT_FALLBACK = 1

/** 从站点配置取每人绑卡上限；缺失或非法时回落 1 张（老行为）。 */
export function bankCardLimit(config) {
  const n = Number(config?.maxBankCards)
  return Number.isInteger(n) && n >= 1 ? n : BANK_CARD_LIMIT_FALLBACK
}

/**
 * 站点的 App 下载地址。
 *
 * 地址存在 site 行上（迁移 00072），随 /app/getSiteConfig 下发。空串 = 未配置：
 * 「我的」页不显示下载入口（默认就是未配置）。只认字符串、只做 trim、不做 URL
 * 校验：非字符串（缓存被写过别的形状）一律按未配置处理，绝不显示一个点开必坏的
 * 入口——地址是后台运营配的，不是会员输入，配错的后果是点了打不开，
 * 与客服链接同一取向。
 */
export function appDownloadUrl(config) {
  const value = config?.appDownloadUrl
  return typeof value === 'string' ? value.trim() : ''
}

/**
 * 站点是否启用了推广短链（迁移 00076）。
 *
 * 随 /app/getSiteConfig 下发。只有明确为 true 才算启用：缓存里可能是旧配置、
 * 字段缺失或被写过别的形状，这时按「没开」处理，继续用原来的 /e/ 长链——
 * 推广入口不能因为一次配置读取失败而消失。后端还会再检查短链服务地址和令牌，
 * 任何一项没配好都会回 enabled=false，H5 同样回落长链。
 */
export function shortLinkEnabled(config) {
  return config?.shortLinkEnabled === true
}

// 收款账号的类型（bank_code_config.account_type，00066）。
//
// 各国收款账号不都是纯数字银行卡号：巴西 PIX 的邮箱键（amy@gmail.com）、
// 随机码（UUID）、印度 UPI VPA 都是文本键。绑卡输入框的键盘、输入过滤和
// 提交校验都按它切换，不能在 H5 里写死「只收数字」——写死了巴西就绑不上卡。
export const ACCOUNT_KINDS = ['digits', 'email', 'text']

/** 判断一个账号类型是否合法，未知类型按 digits 处理（老行为）。 */
export function validAccountKind(kind) {
  return ACCOUNT_KINDS.includes(kind) ? kind : 'digits'
}

/**
 * 文本键（email/UUID）的固定长度上限。
 *
 * 站点的 bank_account_min/max_length（00062）是按**银行卡号**定的，PIX 邮箱
 * 键和 UUID 随机码不适用：邮箱常见 40+ 位、UUID 36 位。所以这两种类型不听
 * 站点长度，统一 64（与后端 player.BankAccountRule 的 emailMaxLength =
 * textMaxLength 同值）；digits（银行卡号）仍完全按站点配置。
 */
export const TEXT_ACCOUNT_MAX_LENGTH = 64

/**
 * 按账号类型给出「这一种键用哪个长度范围」。
 *
 * @param {object} rule 站点的 bankAccountRule（digits 用的）
 * @param {string} [kind] 账号类型
 * @returns {{minLength: number, maxLength: number}}
 */
export function bankAccountRuleForKind(rule, kind = 'digits') {
  if (validAccountKind(kind) === 'email' || validAccountKind(kind) === 'text') {
    return { minLength: 0, maxLength: TEXT_ACCOUNT_MAX_LENGTH }
  }
  return { minLength: rule.minLength, maxLength: rule.maxLength }
}

/**
 * 收款账号的输入过滤，按类型不同：
 *
 * - digits：只留数字并截到上限（默认，银行卡号）；
 * - email：小写、去掉空白（PIX 邮箱键大小写不敏感，PIX 规范按小写存储），
 *   保留 @ / . / _ / 等原样字符；
 * - text：只去首尾空白、保留原样字符（UUID 的连字符要留着）。
 *
 * 这是输入过滤，不是校验：提交前还要按 minLength/maxLength 再查一遍。
 */
export function sanitizeBankAccount(value, rule = BANK_ACCOUNT_FALLBACK, kind = 'digits') {
  const s = String(value ?? '')
  const limit = bankAccountRuleForKind(rule, kind).maxLength
  if (validAccountKind(kind) === 'email') {
    return s.toLowerCase().replace(/\s/g, '').slice(0, limit)
  }
  if (validAccountKind(kind) === 'text') {
    return s.trim().slice(0, limit)
  }
  return s.replace(/\D/g, '').slice(0, limit)
}

/**
 * 邮箱收款键的形态校验：恰一个 @、@ 后有点、无空白。
 *
 * 邮箱格式的完整校验是渠道的事，这里只挡「显然不是邮箱」的输入。与后端
 * player.BankAccountRule.ValidAccount 的 email 分支同一取向。
 */
export function isEmailAccount(value) {
  const s = String(value ?? '')
  const at = s.indexOf('@')
  if (at <= 0 || at !== s.lastIndexOf('@') || at === s.length - 1 || /\s/.test(s)) {
    return false
  }
  return s.indexOf('.', at) > 0
}

/**
 * 菲律宾电子钱包手机号的位数（GCash/Maya）：不带国家码的 10 位。
 * 与后端接收口径一致（只存 10 位数字，+63 / 前导 0 一律不在输入范围）。
 */
export const PHONE_ACCOUNT_LENGTH = 10

/** 电子钱包手机号的固定长度规则（10 位），不随站点银行卡位数配置。 */
export function phoneAccountRule() {
  return { minLength: PHONE_ACCOUNT_LENGTH, maxLength: PHONE_ACCOUNT_LENGTH }
}

/** 电子钱包手机号的输入过滤：只留数字并截到 10 位。 */
export function sanitizePhoneAccount(value) {
  return String(value ?? '')
    .replace(/\D/g, '')
    .slice(0, PHONE_ACCOUNT_LENGTH)
}

/**
 * 电子钱包手机号的形态校验：10 位数字、以 9 开头（如 9171234567）。
 * 菲律宾手机号一般以 9 开头组成 10 位数字，GCash/Maya 出款账号即此形态。
 */
export function isPhoneAccount(value) {
  return /^9\d{9}$/.test(String(value ?? ''))
}

/**
 * 缓存的站点配置还能直接拿来用多久（毫秒）。
 *
 * 站点配置（皮肤、货币、区号、时区、logo、邀请码规则）运营改一次能管很久，而
 * `syncSiteConfig` 以前每次启动都阻塞着去取一遍 —— 会员一天开七八次 App，就是
 * 七八次请求，每一次还都挡在首屏前面。
 *
 * 半小时是这么定的：会员的使用是一阵一阵的（看收益、充值、看团队，几分钟内开
 * 关好几次），一个半小时的窗口刚好把一整阵收进一次请求；而运营改皮肤或货币
 * 符号这种事一个站一辈子也就几次，晚半小时生效没有代价。
 *
 * **注册页不受影响**：第一次访问的人没有缓存，走的是阻塞取回那条路，拿到的
 * 邀请码规则一定是最新的。位数过期会把粘进来的码截断成「已经填好却提交不了」
 * （见 AGENTS.md），而那条路径上的人恰好永远是新访客。
 */
export const SITE_CONFIG_TTL_MS = 30 * 60 * 1000

/**
 * 启动时该怎么拿站点配置。
 *
 * - `fetch`：没有缓存，必须等请求回来 —— 皮肤决定路由和主题，得在 createApp 前就位。
 * - `cache`：缓存还新鲜，一个请求都不发。
 * - `revalidate`：缓存过期了，先用旧的把 App 启起来，后台顺手刷新给下次用。
 *
 * @param {boolean} hasCache 本地是否已有缓存的配置
 * @param {number} ageMs 缓存取回来已经多久；取不到时间戳时传 Infinity
 * @param {number} [ttlMs] 新鲜度窗口
 * @returns {'fetch'|'cache'|'revalidate'}
 */
export function siteConfigStrategy(hasCache, ageMs, ttlMs = SITE_CONFIG_TTL_MS) {
  if (!hasCache) return 'fetch'
  // 时间戳缺失或是坏值（老版本存的缓存没有时间戳、用户把系统时间往前调过）一律
  // 当过期：退到 revalidate 仍然能立刻启动，且这一次就把时间戳补上。当成 fetch
  // 等于让所有老用户再阻塞一次，当成 cache 则永远不会再刷新。
  // 负数是「时间戳在未来」，同样只能当过期 —— 手机上改系统时间很常见。
  return Number.isFinite(ageMs) && ageMs >= 0 && ageMs < ttlMs ? 'cache' : 'revalidate'
}
