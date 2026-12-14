<template>
  <view class="page">
    <view class="hero">
      <text class="hero-title">香山遗韵</text>
      <text class="hero-sub">五个本地非遗项目 · AI 讲解</text>
    </view>

    <view class="search">
      <input
        v-model="keyword"
        class="search-input"
        placeholder="搜索项目名称"
        confirm-type="search"
        @confirm="reload"
      />
      <button class="search-btn" size="mini" @tap="reload">搜索</button>
    </view>

    <scroll-view scroll-x class="tabs">
      <view
        v-for="c in categories"
        :key="c"
        :class="['tab', category === c ? 'tab-active' : '']"
        @tap="pick(c)"
      >{{ c || '全部' }}</view>
    </scroll-view>

    <view v-if="loading" class="tip">加载中…</view>
    <view v-else-if="!list.length" class="tip">没有找到项目</view>

    <view v-for="item in list" :key="item.id" class="card" @tap="goDetail(item.id)">
      <image class="card-cover" :src="fileUrl(item.cover_url)" mode="aspectFill" />
      <view class="card-body">
        <view class="card-title">{{ item.title }}</view>
        <view class="card-tags">
          <text class="chip">{{ item.category }}</text>
          <text class="chip ghost">{{ item.level }}</text>
        </view>
        <view class="card-summary">{{ item.summary }}</view>
        <view class="card-stats">
          <text>浏览 {{ item.view_count }}</text>
          <text>收藏 {{ item.favorite_count }}</text>
          <text>评论 {{ item.comment_count }}</text>
        </view>
      </view>
    </view>

    <view class="bottom">
      <button class="mine-btn" @tap="goMine">{{ user ? user.nickname || user.username : '未登录 · 点我登录' }}</button>
    </view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onShow, onPullDownRefresh } from '@dcloudio/uni-app'
import { get, fileUrl, getUser } from '@/utils/request'

const list = ref([])
const keyword = ref('')
const category = ref('')
const loading = ref(false)
const user = ref(null)
const categories = ['', '传统舞蹈', '民俗', '传统技艺']

async function load() {
  loading.value = true
  try {
    const data = await get('/heritage-items', {
      page: 1,
      pageSize: 20,
      keyword: keyword.value,
      category: category.value
    })
    list.value = data.list
  } catch (e) {
    list.value = []
  } finally {
    loading.value = false
  }
}

function reload() {
  load()
}

function pick(c) {
  category.value = c
  load()
}

function goDetail(id) {
  uni.navigateTo({ url: '/pages/detail/detail?id=' + id })
}

function goMine() {
  if (!user.value) return uni.navigateTo({ url: '/pages/login/login' })
  uni.navigateTo({ url: '/pages/mine/mine' })
}

onShow(() => {
  user.value = getUser()
  load()
})

onPullDownRefresh(async () => {
  await load()
  uni.stopPullDownRefresh()
})
</script>

<style>
.page { padding: 16px 14px 90px; background: #f5f3ef; min-height: 100vh; }
.hero {
  background: linear-gradient(120deg, #2f2a26, #5c4a3d);
  border-radius: 12px;
  padding: 22px 18px;
  color: #f3ede4;
  margin-bottom: 14px;
}
.hero-title { display: block; font-size: 22px; letter-spacing: 4px; margin-bottom: 6px; }
.hero-sub { font-size: 12px; color: #d6cab9; }
.search { display: flex; gap: 8px; margin-bottom: 12px; }
.search-input {
  flex: 1; height: 38px; background: #fff; border-radius: 19px;
  padding: 0 16px; font-size: 14px;
}
.search-btn {
  margin: 0; height: 38px; line-height: 38px; border-radius: 19px;
  background: #8c2f22; color: #fff; font-size: 14px; padding: 0 18px;
}
.tabs { white-space: nowrap; margin-bottom: 12px; }
.tab {
  display: inline-block; padding: 6px 14px; margin-right: 8px;
  background: #fff; border-radius: 14px; font-size: 13px; color: #6b6259;
}
.tab-active { background: #8c2f22; color: #fff; }
.tip { text-align: center; color: #9a9188; font-size: 13px; padding: 30px 0; }
.card {
  background: #fff; border-radius: 12px; overflow: hidden;
  margin-bottom: 14px; box-shadow: 0 1px 6px rgba(0, 0, 0, .05);
}
.card-cover { width: 100%; height: 190px; display: block; background: #e9e4dc; }
.card-body { padding: 12px 14px 14px; }
.card-title { font-size: 16px; font-weight: 600; margin-bottom: 8px; }
.card-tags { display: flex; gap: 6px; margin-bottom: 8px; }
.chip {
  font-size: 11px; padding: 2px 8px; border-radius: 9px;
  background: #f0ece5; color: #6b6259;
}
.chip.ghost { background: #fff; border: 1px solid #e7e1d8; }
.card-summary {
  font-size: 12px; color: #6b6259; line-height: 1.6; margin-bottom: 10px;
  overflow: hidden; text-overflow: ellipsis; display: -webkit-box;
  -webkit-line-clamp: 2; -webkit-box-orient: vertical;
}
.card-stats { display: flex; gap: 14px; font-size: 11px; color: #9a9188; }
.bottom { position: fixed; left: 0; right: 0; bottom: 0; padding: 10px 14px 18px; background: #f5f3ef; }
.mine-btn {
  background: #fff; color: #5b5248; font-size: 14px;
  border-radius: 22px; border: 1px solid #e7e1d8;
}
</style>
