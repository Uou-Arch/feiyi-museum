<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'

const route = useRoute()
const router = useRouter()
const store = useUserStore()

const menus = [
  { path: '/admin/dashboard', label: '数据看板', icon: 'DataLine' },
  { path: '/admin/items', label: '项目管理', icon: 'Files' },
  { path: '/admin/timeline', label: '时间轴配置', icon: 'Clock' },
  { path: '/admin/media', label: '素材管理', icon: 'Picture' },
  { path: '/admin/comments', label: '评论审核', icon: 'ChatDotSquare' },
  { path: '/admin/logs', label: '操作日志', icon: 'Document' }
]

const active = computed(() => route.path)
const currentLabel = computed(() => menus.find((m) => m.path === route.path)?.label || '管理后台')

async function onLogout() {
  await store.logout()
  ElMessage.success('已退出')
  router.push('/login')
}
</script>

<template>
  <el-container class="admin">
    <el-aside width="210px" class="aside">
      <div class="logo" @click="router.push('/')">
        <span class="mark">遗</span> 非遗数字馆
      </div>
      <el-menu :default-active="active" router class="menu">
        <el-menu-item v-for="m in menus" :key="m.path" :index="m.path">
          <el-icon><component :is="m.icon" /></el-icon>
          <span>{{ m.label }}</span>
        </el-menu-item>
      </el-menu>
    </el-aside>

    <el-container>
      <el-header class="header">
        <div class="header-left">
          <span class="crumb">管理后台 / {{ currentLabel }}</span>
        </div>
        <div class="header-right">
          <el-button text @click="router.push('/')">返回前台</el-button>
          <el-divider direction="vertical" />
          <span class="who">{{ store.displayName }}（管理员）</span>
          <el-button text type="danger" @click="onLogout">退出</el-button>
        </div>
      </el-header>
      <el-main class="content">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<style scoped>
.admin { min-height: 100vh; }
.aside { background: #221d19; color: #e8e0d5; }
.logo {
  height: 60px; display: flex; align-items: center; gap: 10px;
  padding: 0 18px; font-size: 17px; letter-spacing: 2px; cursor: pointer;
  border-bottom: 1px solid #352e28;
}
.mark { width: 26px; height: 26px; display: grid; place-items: center; background: #8c2f22; border-radius: 5px; font-size: 14px; }
.menu { border: none; background: transparent; }
.menu :deep(.el-menu-item) { color: #bfb5a9; }
.menu :deep(.el-menu-item:hover) { background: #2e2823; color: #fff; }
.menu :deep(.el-menu-item.is-active) { background: #8c2f22; color: #fff; }
.header {
  background: #fff; border-bottom: 1px solid #e7e1d8;
  display: flex; align-items: center; justify-content: space-between;
}
.crumb { font-size: 14px; color: #6b6259; }
.header-right { display: flex; align-items: center; gap: 6px; }
.who { font-size: 13px; color: #6b6259; }
.content { background: #f5f3ef; padding: 20px; }
</style>
