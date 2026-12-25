import assert from 'node:assert/strict'
import test from 'node:test'

import {
  acceptInviteCode,
  appDownloadUrl,
  bankAccountRule,
  bankAccountRuleForKind,
  bankCardLimit,
  BANK_CARD_LIMIT_FALLBACK,
  COLUMN_DEFAULTS,
  INVITE_CODE_FALLBACK,
  isEmailAccount,
  isPhoneAccount,
  phoneAccountRule,
  pickInviteCode,
  sanitizePhoneAccount,
  SITE_CONFIG_TTL_MS,
  inviteCodeRule,
  sanitizeBankAccount,
  sanitizeInviteCode,
  shortLinkEnabled,
  siteConfigStrategy,
  siteLogoPath,
  siteTenantOverrides,
} from './siteConfigRules.js'

// 皮肤自带的租户配置，站点没配时就是它生效。取自 tenants.nigeria。
const skinTenant = {
  dialCode: '234',
  timezone: 'Africa/Lagos',
  currencySymbol: '₦',
  currencySpace: true,
}

const merged = (siteConfig) => ({ ...skinTenant, ...siteTenantOverrides(siteConfig) })

test('站点行还停在列默认值时，回落到皮肤自带的国家配置', () => {
  // 线上 81 个站里 37 个货币还是 USD、29 个时区还是 UTC，而它们的 H5 现在显示
  // 的是 ₦ 和 Africa/Lagos。无条件信站点行，这些站会当场从 ₦ 变成 $。
  const atDefaults = {
    currencyCode: COLUMN_DEFAULTS.currencyCode,
    currencySymbol: COLUMN_DEFAULTS.currencySymbol,
    dialCode: COLUMN_DEFAULTS.dialCode,
    timezone: COLUMN_DEFAULTS.timezone,
  }
  assert.deepEqual(merged(atDefaults), skinTenant)
})

test('站点真的配了就盖掉皮肤', () => {
  const ghana = {
    currencyCode: 'GHS',
    currencySymbol: 'GH₵',
    currencyDecimals: 2,
    currencySpace: false,
    dialCode: '233',
    timezone: 'Africa/Accra',
  }
  assert.deepEqual(merged(ghana), {
    dialCode: '233',
    timezone: 'Africa/Accra',
    currencySymbol: 'GH₵',
    currencyCode: 'GHS',
    currencySpace: false,
    currencyDecimals: 2,
  })
})

test('逐字段判断：配了区号没配货币，只盖区号', () => {
  // 线上正是这个形状——81 个站的 dial_code 全填了，货币却有 37 个没填。
  const partial = {
    currencySymbol: COLUMN_DEFAULTS.currencySymbol,
    currencyCode: COLUMN_DEFAULTS.currencyCode,
    dialCode: '233',
    timezone: COLUMN_DEFAULTS.timezone,
  }
  assert.deepEqual(merged(partial), { ...skinTenant, dialCode: '233' })
})

test('currencySpace 跟着货币符号走，不单独生效', () => {
  // currencySpace 的列默认是 true，布尔区分不出「没配」和「配成了 true」。
  // 没有货币符号时它本来也没有意义——单独让它生效等于拿一个猜出来的值
  // 去改所有站的金额排版。
  const spaceOnly = {
    currencySymbol: COLUMN_DEFAULTS.currencySymbol,
    currencySpace: false,
  }
  assert.equal(merged(spaceOnly).currencySpace, true, 'currencySpace 不该在没有货币符号时生效')
})

test('空串和空白当作没配', () => {
  assert.deepEqual(merged({ dialCode: '', timezone: '   ' }), skinTenant)
})

test('没有站点配置时原样返回皮肤那份', () => {
  assert.deepEqual(merged(null), skinTenant)
  assert.deepEqual(merged(undefined), skinTenant)
})

test('两侧空白会被剥掉，不会带进拼出来的区号', () => {
  assert.equal(merged({ dialCode: ' 233 ' }).dialCode, '233')
})

test('logo 没配返回空串，配了返回路径', () => {
  assert.equal(siteLogoPath(null), '')
  assert.equal(siteLogoPath({ logoImage: '' }), '')
  assert.equal(siteLogoPath({ logoImage: 'site/logo.png' }), 'site/logo.png')
})

// 邀请码规则以前写死在两处、互不认识：后端固定 6 位大写字母加数字，
// H5 注册页固定 maxlength="6"。改一边另一边就断 —— 粘一个更长的码进注册页
// 只留前 6 位，然后报「邀请码无效」，而运营看不出和长度有任何关系。

test('邀请码规则按站点下发的取', () => {
  const r = inviteCodeRule({
    inviteCodeCharset: 'digits',
    inviteCodeCase: 'lower',
    inviteCodeLength: 9,
  })
  assert.deepEqual(r, { charset: 'digits', case: 'lower', length: 9 })
})

// 注册是会员唯一的入口。配置取不到、或某一项写歪，不能让整站注册不了 ——
// 回落到老行为（6 位、数字加大写字母）。
test('配置缺失或非法时回落到老行为', () => {
  const legacy = { charset: 'alnum', case: 'upper', length: 6 }
  assert.deepEqual(inviteCodeRule(null), legacy)
  assert.deepEqual(inviteCodeRule({}), legacy)
  assert.deepEqual(
    inviteCodeRule({
      inviteCodeCharset: 'hex',
      inviteCodeCase: 'camel',
      inviteCodeLength: 0,
    }),
    legacy,
  )
})

// 上限跟着后端 CHECK（00055）和 sys_player.invite_code 的列宽走。
// 这边放得比后端宽的话，会员能打进一个后端永远生成不出来的长度。
test('位数超出范围时不采信', () => {
  assert.equal(inviteCodeRule({ inviteCodeLength: 13 }).length, 6)
  assert.equal(inviteCodeRule({ inviteCodeLength: 3 }).length, 6)
  assert.equal(inviteCodeRule({ inviteCodeLength: 12 }).length, 12)
  assert.equal(inviteCodeRule({ inviteCodeLength: 4 }).length, 4)
})

test('输入过滤按字符集和大小写来', () => {
  const digits = { charset: 'digits', case: 'mixed', length: 8 }
  // 纯数字忽略大小写：数字没有大小写。
  assert.equal(sanitizeInviteCode('a1B2-c3', digits), '123')

  const upper = { charset: 'letters', case: 'upper', length: 6 }
  assert.equal(sanitizeInviteCode('aA1bB2', upper), 'AB')

  const mixed = { charset: 'alnum', case: 'mixed', length: 6 }
  assert.equal(sanitizeInviteCode('aA1 bB2!', mixed), 'aA1bB2')
})

// 链接带进来的 `?c=` 是外部输入。截断要按规则的位数，不是写死的 6。
test('输入过滤截到规则的位数', () => {
  const r = { charset: 'alnum', case: 'upper', length: 9 }
  assert.equal(sanitizeInviteCode('SMOKEAG01', r), 'SMOKEAG01')
  assert.equal(sanitizeInviteCode('SMOKEAG01XYZ', r), 'SMOKEAG01')
})

// 被清洗改动过的码不能只读预填：只读框改不了，提交又必定失败。
// 6 位回落规则下，路径里的 9 位码 / 带空格码 / 小写码都应回落到手输。
test('acceptInviteCode 只接受清洗后与原文完全一致的码', () => {
  const legacyRule = INVITE_CODE_FALLBACK
  assert.equal(acceptInviteCode('2DARM4', legacyRule), '2DARM4')
  // 前后空白先 trim，不算改变。
  assert.equal(acceptInviteCode(' 2DARM4 ', legacyRule), '2DARM4')
  // 截断：9 位码在 6 位规则下不可用。
  assert.equal(acceptInviteCode('SMOKEAG01', legacyRule), '')
  // 过滤：内部空格会被丢掉。
  assert.equal(acceptInviteCode('AB CD', legacyRule), '')
  // 大小写不符：upper 规则下小写字母会被丢掉。
  assert.equal(acceptInviteCode('lower99', legacyRule), '')
  assert.equal(acceptInviteCode('', legacyRule), '')
  assert.equal(acceptInviteCode(undefined, legacyRule), '')
  // 短于后端最小长度（inviteMinLength = 4）的码同样不可用。
  assert.equal(acceptInviteCode('A', legacyRule), '')
  assert.equal(acceptInviteCode('AB', legacyRule), '')
  assert.equal(acceptInviteCode('ABC', legacyRule), '')
  // 达到最小值 4 的码可以（不要求等于规则位数 6：旧短码后端仍按精确串查找）。
  assert.equal(acceptInviteCode('ABCD', legacyRule), 'ABCD')
  // 规则允许 9 位时，同一个码完全一致可用。
  assert.equal(
    acceptInviteCode('SMOKEAG01', { length: 9, charset: 'alnum', case: 'upper' }),
    'SMOKEAG01',
  )
})

// 路径参数优先，但残码不能挡住后面的有效来源。
test('pickInviteCode 按 路径 → ?c= → localStorage 顺序取第一个可用码', () => {
  assert.equal(pickInviteCode(['2DARM4', 'OLDOLD', '']), '2DARM4')
  // 路径码被截断（9 位 > 6 位规则）→ 用 ?c=。
  assert.equal(pickInviteCode(['UPPER99', '2DARM4', 'OLDOLD']), '2DARM4')
  // 前两个非法（截断 / 含空格）→ 用 localStorage。
  assert.equal(pickInviteCode(['UPPER99', 'AB CD', 'OLDOLD']), 'OLDOLD')
  // 全部太短 → 空串。
  assert.equal(pickInviteCode(['A', 'AB', 'ABC']), '')
})

test('没有缓存时必须等请求回来：皮肤要在 createApp 之前就位', () => {
  assert.equal(siteConfigStrategy(false, Infinity), 'fetch')
  // 有时间戳但没有配置，仍然是第一次。
  assert.equal(siteConfigStrategy(false, 0), 'fetch')
})

test('缓存还新鲜时一个请求都不发', () => {
  assert.equal(siteConfigStrategy(true, 0), 'cache')
  assert.equal(siteConfigStrategy(true, SITE_CONFIG_TTL_MS - 1), 'cache')
})

test('缓存过期时先用旧的启动，不要又阻塞一次', () => {
  assert.equal(siteConfigStrategy(true, SITE_CONFIG_TTL_MS), 'revalidate')
  assert.equal(siteConfigStrategy(true, SITE_CONFIG_TTL_MS * 100), 'revalidate')
})

// 老版本存下的缓存没有时间戳，用户改过系统时间也会算出负数或 NaN。
// 这些都必须是 revalidate：当成 fetch 等于让所有老用户再阻塞一次，
// 当成 cache 则永远不再刷新。
test('时间戳缺失或是坏值时走 revalidate，既不阻塞也不会永不刷新', () => {
  for (const age of [Infinity, NaN, -1, undefined, null]) {
    assert.equal(siteConfigStrategy(true, age), 'revalidate', `age=${String(age)}`)
  }
})

// 银行卡号长度按站点配：各国账号长度不同（安哥拉/莫桑比克常见 21 位、
// 尼日利亚 NUBAN 是 10 位），写死任何一个都会让另一边绑不上卡。

test('银行卡号规则按站点下发的取', () => {
  assert.deepEqual(bankAccountRule({ bankAccountMinLength: 21, bankAccountMaxLength: 21 }), {
    minLength: 21,
    maxLength: 21,
  })
  assert.deepEqual(bankAccountRule({ bankAccountMinLength: 10, bankAccountMaxLength: 10 }), {
    minLength: 10,
    maxLength: 10,
  })
})

// 绑卡和提现都是会员必经之路：配置取不到或写歪时回落到默认范围（与 00062 的列默认一致）。
test('银行卡号配置缺失或非法时回落默认 6–21', () => {
  const fallback = { minLength: 6, maxLength: 21 }
  assert.deepEqual(bankAccountRule(null), fallback)
  assert.deepEqual(bankAccountRule({}), fallback)
  assert.deepEqual(
    bankAccountRule({ bankAccountMinLength: 20, bankAccountMaxLength: 10 }),
    fallback,
  )
  assert.deepEqual(
    bankAccountRule({ bankAccountMinLength: 6, bankAccountMaxLength: 129 }),
    fallback,
  )
  assert.deepEqual(bankAccountRule({ bankAccountMinLength: 0, bankAccountMaxLength: 21 }), fallback)
})

// 每人绑卡上限按站点配（00069，site.max_bank_cards，随 /app/getSiteConfig 下发）。
// H5 只在「我的银行卡」页决定要不要展示「添加银行卡」入口时读它。
test('绑卡上限按站点下发的取', () => {
  assert.equal(bankCardLimit({ maxBankCards: 3 }), 3)
  assert.equal(bankCardLimit({ maxBankCards: 2 }), 2)
})

// 绑卡是会员必经之路：配置取不到或写歪时回落到 1（老行为，与 00069 的列默认一致）。
// 回落成 1 只是没放开上限；回落成 0 才危险——那等于不设上限。
test('绑卡上限缺失或非法时回落 1', () => {
  assert.equal(bankCardLimit(null), BANK_CARD_LIMIT_FALLBACK)
  assert.equal(bankCardLimit({}), BANK_CARD_LIMIT_FALLBACK)
  assert.equal(bankCardLimit({ maxBankCards: 0 }), BANK_CARD_LIMIT_FALLBACK)
  assert.equal(bankCardLimit({ maxBankCards: -1 }), BANK_CARD_LIMIT_FALLBACK)
  assert.equal(bankCardLimit({ maxBankCards: '2.5' }), BANK_CARD_LIMIT_FALLBACK)
  assert.equal(bankCardLimit({ maxBankCards: 'abc' }), BANK_CARD_LIMIT_FALLBACK)
})

// App 下载地址存在 site 行上（00072），随 /app/getSiteConfig 下发。空串 = 未配置，
// 「我的」页据此不显示下载入口（列默认就是空串，所以默认不显示）。
test('App 下载地址按站点下发的取，两侧空白剥掉', () => {
  assert.equal(
    appDownloadUrl({ appDownloadUrl: 'https://dl.example.test/app/?c=abc' }),
    'https://dl.example.test/app/?c=abc',
  )
  assert.equal(
    appDownloadUrl({ appDownloadUrl: '  https://dl.example.test/app/  ' }),
    'https://dl.example.test/app/',
  )
})

// 地址是后台运营配的，不是会员输入：缺了、空了、或值不是字符串（表单/缓存被写过
// 别的形状），都按「未配置」处理——绝不显示一个点开必坏的入口。
test('App 下载地址空串、缺失或非字符串都当未配置', () => {
  assert.equal(appDownloadUrl(null), '')
  assert.equal(appDownloadUrl({}), '')
  assert.equal(appDownloadUrl({ appDownloadUrl: '' }), '')
  assert.equal(appDownloadUrl({ appDownloadUrl: '   ' }), '')
  assert.equal(appDownloadUrl({ appDownloadUrl: 12345 }), '')
  assert.equal(appDownloadUrl({ appDownloadUrl: true }), '')
})

// 推广短链开关（00076）：只有明确 true 才算启用。旧缓存、字段缺失或缓存被写过
// 别的形状时继续用 /e/ 长链——不能因为一次配置读取把推广入口弄没。
test('推广短链只在站点明确启用时生效', () => {
  assert.equal(shortLinkEnabled({ shortLinkEnabled: true }), true)
  assert.equal(shortLinkEnabled({ shortLinkEnabled: false }), false)
  assert.equal(shortLinkEnabled({ shortLinkEnabled: 'true' }), false)
  assert.equal(shortLinkEnabled({}), false)
  assert.equal(shortLinkEnabled(null), false)
})

test('银行卡号输入过滤只留数字并截到上限', () => {
  const rule = { minLength: 21, maxLength: 21 }
  assert.equal(sanitizeBankAccount(' 1234-5678 9012 3456 7890 1 ', rule), '123456789012345678901')
  assert.equal(sanitizeBankAccount('１２３４', rule), '')
})

// 收款账号类型（00066）：不止银行卡号。巴西 PIX 的邮箱键/随机码是文本键，
// 输入过滤不能一律剥成数字，否则 amy@gmail.com 会被打成 amygmailcom。
test('账号按类型过滤：email 小写去空白、text 保留原样（UUID 连字符）', () => {
  const rule = { minLength: 5, maxLength: 128 }
  assert.equal(sanitizeBankAccount('  Amy@Gmail.COM ', rule, 'email'), 'amy@gmail.com')
  assert.equal(
    sanitizeBankAccount('6f9619ff-8b86-d011-b42d-00cf4fc964ff', rule, 'text'),
    '6f9619ff-8b86-d011-b42d-00cf4fc964ff',
  )
  // digits 是默认：不传类型就是老行为。
  assert.equal(sanitizeBankAccount(' 123-456 ', rule), '123456')
})

test('email/text 键的长度不按站点数字规则的 max（上限固定 64）', () => {
  // 站点只配了 6（或实测里的 16）：邮箱键/UUID 不该被它截断。
  const tight = { minLength: 6, maxLength: 16 }
  const email = 'user+shop@averylongdomain.example.co.uk'
  assert.ok(email.length > tight.maxLength, '用例本身要长于站点上限')
  assert.equal(
    sanitizeBankAccount(email, tight, 'email'),
    email.toLowerCase(),
    'email 键不应按站点 max 截断',
  )
  const uuid = '6f9619ff-8b86-d011-b42d-00cf4fc964ff'
  assert.equal(sanitizeBankAccount(uuid, tight, 'text'), uuid, 'UUID 键不应按站点 max 截断')
  // 超过 64 的统一上限还是截。
  assert.ok(sanitizeBankAccount('a'.repeat(60) + '@b.com', tight, 'email').length <= 64)
})

test('绑卡/提现按账号类型取长度范围：email/text 固定 0–64，digits 用站点规则', () => {
  const siteRule = { minLength: 6, maxLength: 21 }
  assert.deepEqual(bankAccountRuleForKind(siteRule, 'digits'), siteRule)
  assert.deepEqual(bankAccountRuleForKind(siteRule, 'email'), { minLength: 0, maxLength: 64 })
  assert.deepEqual(bankAccountRuleForKind(siteRule, 'text'), { minLength: 0, maxLength: 64 })
  assert.deepEqual(bankAccountRuleForKind(siteRule), siteRule, '缺省按 digits')
})

test('邮箱收款键的形态校验只挡显然不是邮箱的输入', () => {
  for (const ok of ['amy@gmail.com', 'amy+shop@example.com']) {
    assert.equal(isEmailAccount(ok), true, `email ${ok} 应通过`)
  }
  for (const bad of ['not-an-email', 'amy@', '@gmail.com', 'amy@a@b.com', 'amy@a b.com', 'a@b']) {
    assert.equal(isEmailAccount(bad), false, `email ${bad} 不应通过`)
  }
})

// 菲律宾电子钱包（GCash/Maya）手机号：10 位、以 9 开头（tenants.walletOnly）。
test('电子钱包手机号长度固定 10，不随站点数字规则', () => {
  assert.deepEqual(phoneAccountRule(), { minLength: 10, maxLength: 10 })
})

test('电子钱包手机号输入过滤只留数字并截到 10 位', () => {
  assert.equal(sanitizePhoneAccount(' 0917-123-4567 '), '09171234567'.slice(0, 10))
  assert.equal(sanitizePhoneAccount('9171234567890'), '9171234567')
  assert.equal(sanitizePhoneAccount('+639171234567'), '6391712345'.slice(0, 10))
  assert.equal(sanitizePhoneAccount('１２３４５'), '')
})

test('电子钱包手机号形态校验：10 位数字、以 9 开头', () => {
  for (const ok of ['9171234567', '9999999999']) {
    assert.equal(isPhoneAccount(ok), true, `phone ${ok} 应通过`)
  }
  for (const bad of [
    '8171234567',
    '917123456',
    '91712345678',
    '09171234567',
    '639171234567',
    '91712a4567',
    '',
  ]) {
    assert.equal(isPhoneAccount(bad), false, `phone ${bad} 不应通过`)
  }
})
