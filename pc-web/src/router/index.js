import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/stores/user'

const routes = [
  { path: '/', name: 'home', component: () => import('@/views/Home.vue') },
  { path: '/item/:id', name: 'item', component: () => import('@/views/ItemDetail.vue') },
  { path: '/login', name: 'login', component: () => import('@/views/Login.vue') },
  {
    path: '/mine',
    name: 'mine',
    component: () => import('@/views/Mine.vue'),
    meta: { requiresAuth: true }
  },
  {
    path: '/admin',
    component: () => import('@/views/admin/Layout.vue'),
    meta: { requiresAuth: true, requiresAdmin: true },
    children: [
      { path: '', redirect: '/admin/dashboard' },
      { path: 'dashboard', name: 'dashboard', component: () => import('@/views/admin/Dashboard.vue') },
      { path: 'items', name: 'adminItems', component: () => import('@/views/admin/ItemManage.vue') },
      { path: 'timeline', name: 'adminTimeline', component: () => import('@/views/admin/TimelineManage.vue') },
      { path: 'media', name: 'adminMedia', component: () => import('@/views/admin/MediaManage.vue') },
      { path: 'comments', name: 'adminComments', component: () => import('@/views/admin/CommentAudit.vue') },
      { path: 'logs', name: 'adminLogs', component: () => import('@/views/admin/AuditLogs.vue') }
    ]
  },
  { path: '/:pathMatch(.*)*', redirect: '/' }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach(async (to) => {
  const store = useUserStore()
  if (!to.meta.requiresAuth) return true

  if (!store.isLogin) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }
  // 有令牌但没用户信息（比如刷新后 permissions 已按设计丢弃）时补一次
  if (!store.userInfo) {
    await store.fetchMe().catch(() => store.logout())
  }
  if (!store.isLogin) return { path: '/login', query: { redirect: to.fullPath } }

  if (to.meta.requiresAdmin && !store.isAdmin) {
    return { path: '/', query: { tips: 'no-permission' } }
  }
  return true
})

export default router
