import { defineStore } from 'pinia'
import request from '@/utils/request'

export const useUserStore = defineStore('user', {
  state: () => ({
    token: '',
    userInfo: null,
    loginTime: 0,
    permissions: []
  }),

  getters: {
    isLogin: (s) => !!s.token,
    isAdmin: (s) => ['admin', 'super'].includes(s.userInfo?.role),
    displayName: (s) => s.userInfo?.nickname || s.userInfo?.username || '游客',
    hasPermission: (s) => (code) => s.permissions.includes(code)
  },

  actions: {
    async login(username, password) {
      const data = await request.post('/auth/login', { username, password })
      this.token = data.token
      this.userInfo = data.user
      this.permissions = data.user.permissions || []
      this.loginTime = Date.now()
      // axios 拦截器从 localStorage 读令牌，这里同步一份
      localStorage.setItem('feiyi-token', this.token)
      return data
    },

    async fetchMe() {
      const user = await request.get('/auth/me')
      this.userInfo = user
      this.permissions = user.permissions || []
      return user
    },

    async logout() {
      if (this.token) await request.post('/auth/logout').catch(() => {})
      this.token = ''
      this.userInfo = null
      this.permissions = []
      this.loginTime = 0
      localStorage.removeItem('feiyi-token')
    }
  },

  persist: {
    key: 'feiyi-user',
    pick: ['token', 'userInfo', 'loginTime']
  }
})
