<template>
  <div class="layout">
    <!--
      底部五个 tab 走 keep-alive（路由的 meta.keepAlive 标记），其余页面每次
      重新 mount。切 tab 不再重跑 onMounted 里那一串请求 —— 实测光是「切回
      首页」一次就是好几个请求，而其中大部分内容后台配一次就不动。切回来
      必须刷新的数据由页面用 useRevisitRefresh 声明。

      用 meta 而不是 keep-alive 的 include：include 按**组件名**匹配，而这些
      页面都是 <script setup> 的 index.vue，没有显式 name，靠名字匹配迟早撞上。
    -->
    <router-view v-slot="{ Component, route: current }">
      <transition name="ww-page" appear>
        <keep-alive>
          <component :is="Component" v-if="current.meta.keepAlive" :key="current.path" />
        </keep-alive>
      </transition>
      <transition name="ww-page" appear>
        <component :is="Component" v-if="!current.meta.keepAlive" :key="current.path" />
      </transition>
    </router-view>

    <AppTabBar v-if="showTabBar" variant="skinSix" />
    <!-- 客服气泡：全局常驻（tab 页与二级页都在），跳 /concierge -->
    <WwFab :label="t('common.support')" @click="goConcierge" />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import AppTabBar from '@/components/tabbar/AppTabBar.vue'
import WwFab from '@/components/base/WwFab.vue'
import { stripSiteCode } from '@/utils/sitePath'

/**
 * 主框架（规划书 §4.3）：路由出口 + 底部胶囊导航 + 客服 FAB。
 *
 * 版心 450px 居中（body 已限宽）；tab 与 FAB 是 fixed 定位，在宽屏下按
 * 版心对齐（见各自组件的样式）。
 */
const route = useRoute()
const router = useRouter()
const { t } = useI18n()

const showTabBar = computed(() => route.meta.showTabBar === true)

const goConcierge = () => {
  // 带邀请码前缀（/c/<code>/concierge）时同样不再重复 push；push 的老路径
  // 由导航守卫补回当前 code。
  if (stripSiteCode(route.path) !== '/concierge') router.push('/concierge')
}
</script>

<style scoped lang="scss">
.layout {
  position: relative;
  min-height: 100vh;
}

/* 页面进入：opacity 0→1 + translateY(6px→0) 180ms（规划书 §3.3） */
.ww-page-enter-active {
  transition:
    opacity 0.18s var(--ease-out-quart),
    transform 0.18s var(--ease-out-quart);
}

.ww-page-enter-from {
  opacity: 0;
  transform: translateY(6px);
}
</style>
