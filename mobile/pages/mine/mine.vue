<template>
  <view class="page">
    <view class="user">
      <view class="avatar">{{ (user?.nickname || user?.username || '游').slice(0, 1) }}</view>
      <view>
        <view class="name">{{ user ? user.nickname || user.username : '未登录' }}</view>
        <view class="sub">{{ user ? (user.role === 'admin' ? '管理员' : '普通用户') : '请先登录' }}</view>
      </view>
    </view>

    <view v-if="!user" class="block">
      <button class="btn" @tap="goLogin">去登录</button>
    </view>

    <block v-else>
      <view class="seg">
        <view :class="['seg-item', tab === 'favorite' ? 'on' : '']" @tap="switchTab('favorite')">收藏</view>
        <view :class="['seg-item', tab === 'comment' ? 'on' : '']" @tap="switchTab('comment')">我的评论</view>
        <view :class="['seg-item', tab === 'view' ? 'on' : '']" @tap="switchTab('view')">最近浏览</view>
      </view>

      <block v-if="tab === 'favorite'">
        <view v-for="row in favorites" :key="row.id" class="row" @tap="goDetail(row.id)">
          <image class="row-cover" :src="fileUrl(row.cover_url)" mode="aspectFill" />
          <view class="row-body">
            <view class="row-title">{{ row.title }}</view>
            <view class="row-sub">{{ row.category }} · {{ row.level }}</view>
          </view>
        </view>
        <view v-if="!favorites.length" class="tip">还没有收藏</view>
      </block>

      <block v-if="tab === 'comment'">
        <view v-for="row in myComments" :key="row.id" class="comment">
          <view class="comment-head">
            <text>{{ row.title }}</text>
            <text :class="['state', 's' + row.status]">{{ statusText[row.status] }}</text>
          </view>
          <view class="comment-body">{{ row.content }}</view>
          <view v-if="row.audit_remark" class="comment-remark">审核意见：{{ row.audit_remark }}</view>
        </view>
        <view v-if="!myComments.length" class="tip">还没有评论</view>
      </block>

      <block v-if="tab === 'view'">
        <view v-for="row in views" :key="row.id" class="row" @tap="goDetail(row.id)">
          <view class="row-body">
            <view class="row-title">{{ row.title }}</view>
            <view class="row-sub">{{ row.viewed_at.slice(0, 10) }}</view>
          </view>
        </view>
        <view v-if="!views.length" class="tip">暂无浏览记录</view>
      </block>

      <button class="logout" @tap="logout">退出登录</button>
    </block>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { get, fileUrl, getUser, clearLogin } from '@/utils/request'

const user = ref(null)
const tab = ref('favorite')
const favorites = ref([])
const myComments = ref([])
const views = ref([])
const statusText = { 0: '待审核', 1: '已通过', 2: '已驳回' }

async function load() {
  user.value = getUser()
  if (!user.value) return
  if (tab.value === 'favorite') {
    const data = await get('/me/favorites', { type: 'favorite', page: 1, pageSize: 50 })
    favorites.value = data.list
  } else if (tab.value === 'comment') {
    const data = await get('/me/comments', { page: 1, pageSize: 50 })
    myComments.value = data.list
  } else {
    const data = await get('/me/recent-views')
    views.value = data.list
  }
}

function switchTab(t) {
  tab.value = t
  load()
}

function goLogin() {
  uni.navigateTo({ url: '/pages/login/login' })
}

function goDetail(id) {
  uni.navigateTo({ url: '/pages/detail/detail?id=' + id })
}

function logout() {
  clearLogin()
  user.value = null
  uni.showToast({ title: '已退出', icon: 'none' })
}

onShow(load)
</script>

<style>
.page { padding: 16px 14px 40px; background: #f5f3ef; min-height: 100vh; }
.user { display: flex; align-items: center; gap: 14px; padding: 16px; background: #fff; border-radius: 12px; }
.avatar {
  width: 48px; height: 48px; border-radius: 24px; background: #8c2f22;
  color: #fff; display: flex; align-items: center; justify-content: center; font-size: 18px;
}
.name { font-size: 16px; font-weight: 600; }
.sub { font-size: 12px; color: #9a9188; margin-top: 4px; }
.block { margin-top: 14px; }
.btn { background: #8c2f22; color: #fff; border-radius: 22px; }
.seg { display: flex; background: #fff; border-radius: 10px; padding: 4px; margin: 14px 0; }
.seg-item { flex: 1; text-align: center; font-size: 13px; padding: 8px 0; border-radius: 8px; color: #6b6259; }
.seg-item.on { background: #8c2f22; color: #fff; }
.row { display: flex; gap: 12px; background: #fff; border-radius: 10px; padding: 10px; margin-bottom: 10px; }
.row-cover { width: 80px; height: 60px; border-radius: 6px; background: #e9e4dc; }
.row-title { font-size: 14px; font-weight: 600; margin-bottom: 6px; }
.row-sub { font-size: 12px; color: #9a9188; }
.comment { background: #fff; border-radius: 10px; padding: 12px; margin-bottom: 10px; }
.comment-head { display: flex; justify-content: space-between; font-size: 12px; color: #6b6259; margin-bottom: 6px; }
.state { padding: 1px 8px; border-radius: 8px; font-size: 11px; }
.s0 { background: #fdf3e6; color: #c98b3a; }
.s1 { background: #eef6ee; color: #5a8a5a; }
.s2 { background: #fdeeee; color: #b5473f; }
.comment-body { font-size: 13px; line-height: 1.6; }
.comment-remark { font-size: 12px; color: #9a9188; margin-top: 6px; }
.logout { margin-top: 18px; background: #fff; color: #b5473f; border-radius: 22px; font-size: 14px; }
.tip { text-align: center; color: #9a9188; font-size: 12px; padding: 20px 0; }
</style>
