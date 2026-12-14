import axios from 'axios'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'

const request = axios.create({
  baseURL: '/api/v1',
  timeout: 15000
})

request.interceptors.request.use((config) => {
  const token = localStorage.getItem('feiyi-token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

request.interceptors.response.use(
  (res) => {
    const body = res.data
    if (body && body.code === 0) return body.data
    ElMessage.error(body?.message || '请求失败')
    if (body?.code === 1002 || body?.code === 1003) useUserStore().logout()
    return Promise.reject(new Error(body?.message || '业务错误'))
  },
  (err) => {
    const status = err.response?.status
    const body = err.response?.data
    if (status === 401) {
      useUserStore().logout()
      ElMessage.error('登录已过期，请重新登录')
    } else if (status === 429) {
      ElMessage.error(body?.message || '操作太频繁，请稍后再试')
    } else {
      ElMessage.error(body?.message || '网络异常，请检查后端是否启动')
    }
    return Promise.reject(err)
  }
)

export default request
