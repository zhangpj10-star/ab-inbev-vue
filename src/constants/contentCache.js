/**
 * 站点静态内容的前端缓存时长（秒）。
 *
 * 1 分钟是按「运营改完多久要看到」定的：banner、产品列表、规则说明、客服这些
 * 运营会在活动期间连着调，改完一分钟内生效基本等于立刻。放长能省更多请求
 * （实测一个会话里这几个接口取了 11 次，其中 10 次可省），但那是拿运营的反馈
 * 速度换的，要改先问清楚。
 *
 * **放在这个没有任何 import 的文件里，不是放 utils/axios.js。**
 * `utils/axios.js` 自己在一个 import 环里（它 import router，router 经由页面又
 * 回到各 api 模块），在环里的模块**求值期**读它的导出会撞上 TDZ：
 * `ReferenceError: Cannot access 'CONTENT_CACHE_SECONDS' before initialization`，
 * 表现是整页白屏 —— 而三个皮肤的构建全都是绿的，只有在浏览器里打开才看得见。
 */
export const CONTENT_CACHE_SECONDS = 60
