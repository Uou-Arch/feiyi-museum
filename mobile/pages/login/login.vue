<template>
  <view class="page">
    <view class="card">
      <view class="title">{{ mode === 'login' ? '登录非遗数字馆' : '注册新账号' }}</view>

      <input v-model="form.username" class="input" placeholder="用户名（4-20 位字母数字）" />
      <input v-if="mode === 'register'" v-model="form.nickname" class="input" placeholder="昵称（可选）" />
      <input v-model="form.password" class="input" password placeholder="密码（8-20 位，含字母数字）" />
      <input v-if="mode === 'register'" v-model="form.confirm" class="input" password placeholder="确认密码" />

      <button class="btn" :loading="loading" @tap="submit">{{ mode === 'login' ? '登录' : '注册' }}</button>

      <view class="switch" @tap="toggleMode">
        {{ mode === 'login' ? '没有账号？去注册' : '已有账号？去登录' }}
      </view>
      <view class="hint">演示账号：demo / Demo@2026</view>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { post, setLogin } from '@/utils/request'

const mode = ref('login')
const loading = ref(false)
const form = ref({ username: '', password: '', confirm: '', nickname: '' })

function toggleMode() {
  mode.value = mode.value === 'login' ? 'register' : 'login'
}

function toast(title) {
  uni.showToast({ title, icon: 'none' })
}

async function submit() {
  const { username, password, confirm, nickname } = form.value
  if (!username || !password) return toast('请填写用户名和密码')

  if (mode.value === 'register') {
    if (!/^[A-Za-z0-9_]{4,20}$/.test(username)) return toast('用户名 4-20 位字母数字下划线')
    if (!/^(?=.*[A-Za-z])(?=.*\d).{8,20}$/.test(password)) return toast('密码 8-20 位，含字母和数字')
    if (password !== confirm) return toast('两次密码不一致')
    loading.value = true
    try {
      await post('/auth/register', { username, password, nickname })
      toast('注册成功，请登录')
      mode.value = 'login'
      form.value.password = ''
      form.value.confirm = ''
    } finally {
      loading.value = false
    }
    return
  }

  loading.value = true
  try {
    const data = await post('/auth/login', { username, password })
    setLogin(data.token, data.user)
    toast('登录成功')
    setTimeout(() => uni.navigateBack(), 500)
  } finally {
    loading.value = false
  }
}
</script>

<style>
.page { padding: 30px 18px; background: #f5f3ef; min-height: 100vh; }
.card { background: #fff; border-radius: 12px; padding: 22px 18px; }
.title { font-size: 18px; font-weight: 600; text-align: center; margin-bottom: 20px; letter-spacing: 2px; }
.input {
  height: 44px; background: #f7f5f1; border-radius: 8px;
  padding: 0 14px; font-size: 14px; margin-bottom: 12px;
}
.btn { background: #8c2f22; color: #fff; border-radius: 22px; font-size: 15px; margin: 8px 0 0; }
.switch { text-align: center; font-size: 13px; color: #8c2f22; padding: 14px 0 4px; }
.hint { text-align: center; font-size: 11px; color: #9a9188; padding-top: 8px; }
</style>
