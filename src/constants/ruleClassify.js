/**
 * 规则说明的分类编号（rule_description.classify）。
 *
 * 后台在「系统配置 → 规则说明」按这个编号写内容，H5 按它取。两边各记各的数字
 * 就是这套东西出过错的原因：「关于我们」原来读 2，而 2 号在库里写的是提现规则
 * ——于是「关于我们」页面显示提现规则，看起来像内容写错了，不像编号错了。
 *
 * 数字收在这一个文件里，别处一律引用常量。改动时必须同步控制台的
 * RULE_CLASSIFY（console-ui/src/utils/fieldLabels.ts）——那是运营看到的下拉选项。
 */

/** 充值规则。也是「平台规则」页和首页公告弹窗（classify=1）读的那一条。 */
export const RULE_RECHARGE = 1

/** 提现规则。 */
export const RULE_WITHDRAW = 2

/** 薪资规则。 */
export const RULE_SALARY = 3

/**
 * 关于我们。
 *
 * 编号 4 而不是 2：2 号在库里全是提现规则的内容（同文件顶部的说明）。
 * 改数据要动别人写的几十条文案，改代码只要这一行。
 */
export const RULE_ABOUT_US = 4

/**
 * 团队规则。
 *
 * 一直是 7；库里多数站点没有这一条，页面取到空内容要整段不渲染，
 * 而不是显示一张空白卡。
 */
export const RULE_TEAM = 7
