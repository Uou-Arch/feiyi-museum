<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import request from '@/utils/request'
import { useUserStore } from '@/stores/user'

const route = useRoute()
const router = useRouter()
const store = useUserStore()

const tab = ref('login')
const loading = ref(false)
const loginForm = ref({ username: '', password: '' })
const regForm = ref({ username: '', password: '', confirm: '', nickname: '' })

async function doLogin() {
  if (!loginForm.value.username || !loginForm.value.password) {
    return ElMessage.warning('请输入用户名和密码')
  }
  loading.value = true
  try {
    await store.login(loginForm.value.username, loginForm.value.password)
    ElMessage.success(`欢迎回来，${store.displayName}`)
    router.push(route.query.redirect || '/')
  } finally {
    loading.value = false
  }
}

async function doRegister() {
  const { username, password, confirm, nickname } = regForm.value
  if (!/^[A-Za-z0-9_]{4,20}$/.test(username)) return ElMessage.warning('用户名 4-20 位字母、数字或下划线')
  if (!/^(?=.*[A-Za-z])(?=.*\d).{8,20}$/.test(password)) return ElMessage.warning('密码 8-20 位，需同时含字母和数字')
  if (password !== confirm) return ElMessage.warning('两次输入的密码不一致')
  loading.value = true
  try {
    await request.post('/auth/register', { username, password, nickname })
    ElMessage.success('注册成功，请登录')
    loginForm.value.username = username
    loginForm.value.password = ''
    tab.value = 'login'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="login-page">
    <el-card class="login-card" shadow="always">
      <h2>{{ tab === 'login' ? '登录非遗数字馆' : '注册新账号' }}</h2>

      <el-tabs v-model="tab">
        <el-tab-pane label="登录" name="login">
          <el-form label-position="top" @submit.prevent>
            <el-form-item label="用户名">
              <el-input v-model="loginForm.username" placeholder="demo" clearable />
            </el-form-item>
            <el-form-item label="密码">
              <el-input v-model="loginForm.password" type="password" show-password placeholder="Demo@2026" @keyup.enter="doLogin" />
            </el-form-item>
            <el-button type="primary" :loading="loading" style="width: 100%" @click="doLogin">登录</el-button>
          </el-form>
          <p class="hint">演示账号：普通用户 demo / Demo@2026　管理员 admin / Admin@2026</p>
        </el-tab-pane>

        <el-tab-pane label="注册" name="register">
          <el-form label-position="top" @submit.prevent>
            <el-form-item label="用户名">
              <el-input v-model="regForm.username" placeholder="4-20 位字母、数字或下划线" />
            </el-form-item>
            <el-form-item label="昵称（可选）">
              <el-input v-model="regForm.nickname" placeholder="展示用昵称" />
            </el-form-item>
            <el-form-item label="密码">
              <el-input v-model="regForm.password" type="password" show-password placeholder="8-20 位，含字母和数字" />
            </el-form-item>
            <el-form-item label="确认密码">
              <el-input v-model="regForm.confirm" type="password" show-password />
            </el-form-item>
            <el-button type="primary" :loading="loading" style="width: 100%" @click="doRegister">注册</el-button>
          </el-form>
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<style scoped>
.login-page { display: flex; justify-content: center; padding: 40px 16px; }
.login-card { width: 420px; border-radius: 10px; }
.login-card h2 { margin: 0 0 16px; font-size: 20px; text-align: center; letter-spacing: 2px; }
.hint { margin-top: 14px; font-size: 12px; color: #9a9188; line-height: 1.6; }
</style>
