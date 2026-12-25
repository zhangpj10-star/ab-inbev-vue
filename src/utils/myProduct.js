/**
 * 我的产品映射的纯函数。
 *
 * 放在这里而不是 api/myProduct.js：那个模块 import 了 axios（在 import 环里），
 * `node --test` 直接 import 不进来。api/myProduct.js 原样再导出，页面的
 * import 路径保持不变。
 */

// 后端返回的时间**已经是站点本地墙上时间**：Go 侧所有面向会员的时间戳都走同一句
// to_char(<列> AT TIME ZONE <站点时区>, 'YYYY-MM-DD HH24:MI:SS')，规矩写在
// financial-world-go/internal/repository/timezone.go，回归在 timezone_test.go。
// 所以这里只透传，和 mine / myteam / recharge 的 createTime 一样。
//
// **不要在这里加时区换算。** 曾经有一段
// moment.tz(input, 'Africa/Maputo').tz(租户时区)：那是老 Java 后端的补偿——那时
// MySQL 用 --default-time-zone=+02:00，对所有站点都返回 Maputo 本地时间，前端补一次
// 才对得上。换成 Go 之后后端改成按站点渲染，这段补偿就成了**第二次**换算，偏差等于
// 「租户时区 − Maputo(+2)」：安哥拉(+1) 慢一小时、圣保罗(−3) 慢五小时、马尼拉(+8)
// 快六小时，只有莫桑比克皮肤因为 Maputo→Maputo 空转而正确，所以一直没暴。
const purchaseTimeOf = (item) => String(item.purchaseTime ?? item.createtime ?? '')

export const mapMyProduct = (item = {}, index = 0) => ({
  id: String(item.productId ?? item.id ?? index),
  name: item.productName ?? item.name ?? '',
  productImages: item.productImage ?? '',
  price: String(item.productPrice ?? item.price ?? ''),
  dayincome: String(item.dailyEarnings ?? item.dayincome ?? item.day_income ?? ''),
  all_income: String(item.totalEarnings ?? item.all_income ?? item.total_income ?? ''),
  allday: String(item.earningCycle ?? item.allday ?? item.day ?? ''),
  createtime: purchaseTimeOf(item),
})
