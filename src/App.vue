<template>
  <router-view />

  <!--
    全局登出确认弹窗：唯一触发点在「我的」页（SETTINGS → Log out），
    与 java01-vue 一样挂在应用根上 —— 页面只调 `confirmLogout()` 打开它，
    弹窗自己完成「清 token/缓存 → 回登录页」。
  -->
  <LogoutConfirmDialog />
</template>

<script setup>
import LogoutConfirmDialog from '@/components/base/LogoutConfirmDialog.vue'
</script>

<style scoped></style>
