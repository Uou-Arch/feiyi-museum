<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'

const route = useRoute()
const router = useRouter()
const store = useUserStore()

const isAdminArea = computed(() => route.path.startsWith('/admin'))

function onLogout() {
  store.logout()
  ElMessage.success('已退出登录')
  router.push('/')
}
</script>

<template>
  <div v-if="!isAdminArea">
    <header class="site-header">
      <div class="wrap header-inner">
        <div class="brand" @click="router.push('/')">
          <span class="brand-mark">遗</span>
          <span>非遗数字馆</span>
        </div>
        <nav class="nav">
          <router-link to="/">项目总览</router-link>
          <router-link v-if="store.isLogin" to="/mine">我的</router-link>
          <router-link v-if="store.isAdmin" to="/admin">管理后台</router-link>
        </nav>
        <div class="header-right">
          <template v-if="store.isLogin">
            <span class="who">{{ store.displayName }}</span>
            <el-button text @click="onLogout">退出</el-button>
          </template>
          <el-button v-else type="primary" plain @click="router.push('/login')">登录 / 注册</el-button>
        </div>
      </div>
    </header>
    <main class="wrap main">
      <router-view />
    </main>
    <footer class="site-footer">
      非遗数字馆 · 课程作业演示项目 · 内容素材由 AIGC 生成，仅用于教学
    </footer>
  </div>

  <router-view v-else />
</template>

<style scoped>
.site-header {
  background: #fff;
  border-bottom: 1px solid #e7e1d8;
  position: sticky;
  top: 0;
  z-index: 10;
}
.header-inner {
  height: 64px;
  display: flex;
  align-items: center;
  gap: 32px;
}
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 20px;
  font-weight: 600;
  cursor: pointer;
  letter-spacing: 2px;
}
.brand-mark {
  width: 30px;
  height: 30px;
  display: grid;
  place-items: center;
  background: #8c2f22;
  color: #fff;
  border-radius: 6px;
  font-size: 16px;
}
.nav {
  display: flex;
  gap: 24px;
  font-size: 15px;
  color: #5b5248;
  flex: 1;
}
.nav a.router-link-active {
  color: #8c2f22;
  font-weight: 600;
}
.header-right {
  display: flex;
  align-items: center;
  gap: 8px;
}
.who { font-size: 14px; color: #6b6259; }
.main { padding: 24px 20px 48px; min-height: calc(100vh - 160px); }
.site-footer {
  padding: 20px;
  text-align: center;
  font-size: 12px;
  color: #9a9188;
  border-top: 1px solid #e7e1d8;
}
</style>
