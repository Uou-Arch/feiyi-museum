// 后端地址：H5 用 127.0.0.1，小程序（模拟器/真机）用电脑的局域网 IP
// 电脑换网络后 IP 会变，变了改下面 LAN 这一行，再重新编译
// 查 IP 命令：cmd 里敲 ipconfig，看手机所连那个网卡（一般叫 WLAN / 无线局域网）的 IPv4 地址
// #ifdef H5
// H5 走同源请求：发行包由后端 public 目录同源托管，ORIGIN 为空
// 开发预览（HBuilderX 内置浏览器跑在 8080）没有接口，直连后端 3000
const isDevPreview = typeof location !== 'undefined' && location.port === '8080'
export const ORIGIN = isDevPreview ? 'http://127.0.0.1:3000' : ''
// #endif
// #ifndef H5
export const ORIGIN = 'http://10.241.234.3:3000'
// #endif
const BASE_URL = ORIGIN + '/api/v1'

export function fileUrl(path) {
  if (!path) return ''
  return path.startsWith('http') ? path : ORIGIN + path
}

function core({ url, method = 'GET', data = {} }) {
  return new Promise((resolve, reject) => {
    const header = { 'Content-Type': 'application/json' }
    const token = uni.getStorageSync('feiyi-token')
    if (token) header.Authorization = 'Bearer ' + token

    uni.request({
      url: BASE_URL + url,
      method,
      data,
      header,
      timeout: 15000,
      success(res) {
        const body = res.data
        if (res.statusCode === 401) {
          uni.removeStorageSync('feiyi-token')
          uni.removeStorageSync('feiyi-user')
          uni.showToast({ title: '登录已过期', icon: 'none' })
          return reject(new Error('unauthorized'))
        }
        if (body && body.code === 0) return resolve(body.data)
        uni.showToast({ title: (body && body.message) || '请求失败', icon: 'none' })
        reject(new Error((body && body.message) || 'business error'))
      },
      fail(err) {
        uni.showToast({ title: '网络异常，检查后端是否启动', icon: 'none' })
        reject(err)
      }
    })
  })
}

export const get = (url, data) => core({ url, method: 'GET', data })
export const post = (url, data) => core({ url, method: 'POST', data })
export const del = (url) => core({ url, method: 'DELETE' })

export function getToken() {
  return uni.getStorageSync('feiyi-token') || ''
}

export function getUser() {
  try {
    return JSON.parse(uni.getStorageSync('feiyi-user') || 'null')
  } catch (e) {
    return null
  }
}

export function setLogin(token, user) {
  uni.setStorageSync('feiyi-token', token)
  uni.setStorageSync('feiyi-user', JSON.stringify(user))
}

export function clearLogin() {
  uni.removeStorageSync('feiyi-token')
  uni.removeStorageSync('feiyi-user')
}
