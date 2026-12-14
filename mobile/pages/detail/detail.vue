<template>
  <view class="page">
    <view v-if="loading" class="tip">加载中…</view>

    <block v-else-if="item">
      <image class="cover" :src="fileUrl(item.cover_url)" mode="aspectFill" />
      <view class="head">
        <view class="title">{{ item.title }}</view>
        <view class="tags">
          <text class="chip">{{ item.category }}</text>
          <text class="chip ghost">{{ item.level }}（待核实）</text>
        </view>
        <view class="summary">{{ item.summary }}</view>
        <view class="actions">
          <button class="act" :class="{ on: item.hasFavorite }" size="mini" @tap="toggle('favorite')">
            {{ item.hasFavorite ? '已收藏' : '收藏' }} {{ item.favorite_count }}
          </button>
          <button class="act" :class="{ on: item.hasLike }" size="mini" @tap="toggle('like')">
            {{ item.hasLike ? '已点赞' : '点赞' }} {{ item.like_count }}
          </button>
        </view>
      </view>

      <view class="block">
        <view class="block-title">历史沿革</view>
        <view v-for="node in nodes" :key="node.id" class="node">
          <view class="node-year">{{ node.year_label }}</view>
          <view class="node-title">{{ node.title }}</view>
          <view class="node-desc">{{ node.description }}</view>
        </view>
        <view v-if="!nodes.length" class="tip">暂无时间轴</view>
      </view>

      <view class="block">
        <view class="block-title">影像资料（AI 生成）</view>
        <view class="gallery">
          <image
            v-for="img in gallery"
            :key="img.id"
            class="gallery-img"
            :src="fileUrl(img.url)"
            mode="aspectFill"
            @tap="preview(img.url)"
          />
        </view>
      </view>

      <view class="block">
        <view class="block-title">语音讲解（AI 合成）</view>
        <view v-if="narration" class="audio-row">
          <button class="act" size="mini" @tap="playAudio">
            {{ playing ? '暂停' : '播放' }}
          </button>
          <text class="audio-tip">{{ narration.duration || '约 55 秒' }}</text>
        </view>
        <view v-else class="tip">暂无语音</view>
      </view>

      <view class="block">
        <view class="block-title">数字人导览</view>
        <video
          v-if="avatarVideo"
          class="video"
          :src="fileUrl(avatarVideo.url)"
          :poster="avatarFrame ? fileUrl(avatarFrame.url) : ''"
          controls
        />
        <view v-else class="tip">暂无视频</view>
      </view>

      <view class="block">
        <view class="block-title">观众留言（需审核）</view>
        <textarea v-model="commentText" class="comment-input" maxlength="300" placeholder="说说你的感受" />
        <button class="submit" size="mini" @tap="sendComment">提交评论</button>
        <view v-for="c in comments" :key="c.id" class="comment">
          <view class="comment-head">{{ c.nickname }}</view>
          <view class="comment-body">{{ c.content }}</view>
        </view>
        <view v-if="!comments.length" class="tip">还没有通过审核的留言</view>
      </view>
    </block>

    <view v-else class="tip">项目不存在或已下架</view>
  </view>
</template>

<script setup>
import { ref } from 'vue'
import { onLoad, onUnload } from '@dcloudio/uni-app'
import { get, post, del, fileUrl, getToken } from '@/utils/request'

const item = ref(null)
const nodes = ref([])
const gallery = ref([])
const narration = ref(null)
const avatarVideo = ref(null)
const avatarFrame = ref(null)
const comments = ref([])
const commentText = ref('')
const loading = ref(true)
const playing = ref(false)
let itemId = 0
let audioCtx = null

function ensureLogin() {
  if (getToken()) return true
  uni.navigateTo({ url: '/pages/login/login' })
  return false
}

async function load() {
  loading.value = true
  try {
    const [detail, media, timeline, commentRes] = await Promise.all([
      get('/heritage-items/' + itemId),
      get('/heritage-items/' + itemId + '/media'),
      get('/heritage-items/' + itemId + '/timeline'),
      get('/heritage-items/' + itemId + '/comments', { page: 1, pageSize: 20 })
    ])
    item.value = detail
    nodes.value = timeline.list
    comments.value = commentRes.list
    const all = media.list
    gallery.value = all.filter((m) => m.media_role === 'gallery')
    narration.value = all.find((m) => m.media_role === 'narration')
    avatarVideo.value = all.find((m) => m.media_role === 'avatar_video')
    avatarFrame.value = all.find((m) => m.media_role === 'avatar_frame')
  } catch (e) {
    item.value = null
  } finally {
    loading.value = false
  }
  if (getToken()) post('/heritage-items/' + itemId + '/view').catch(() => {})
}

async function toggle(kind) {
  if (!ensureLogin()) return
  const isFav = kind === 'favorite'
  const active = isFav ? item.value.hasFavorite : item.value.hasLike
  const url = '/heritage-items/' + itemId + '/' + kind
  const res = active ? await del(url) : await post(url)
  if (isFav) item.value.hasFavorite = res.active
  else item.value.hasLike = res.active
  item.value.favorite_count = res.favoriteCount
  item.value.like_count = res.likeCount
}

function playAudio() {
  if (!narration.value) return
  if (!audioCtx) {
    audioCtx = uni.createInnerAudioContext()
    audioCtx.src = fileUrl(narration.value.url)
    audioCtx.onEnded(() => { playing.value = false })
    audioCtx.onError(() => {
      playing.value = false
      uni.showToast({ title: '音频播放失败', icon: 'none' })
    })
  }
  if (playing.value) {
    audioCtx.pause()
    playing.value = false
  } else {
    audioCtx.play()
    playing.value = true
  }
}

function preview(url) {
  uni.previewImage({ urls: gallery.value.map((g) => fileUrl(g.url)), current: fileUrl(url) })
}

async function sendComment() {
  if (!ensureLogin()) return
  if (!commentText.value.trim()) {
    return uni.showToast({ title: '评论不能为空', icon: 'none' })
  }
  await post('/heritage-items/' + itemId + '/comments', { content: commentText.value })
  uni.showToast({ title: '已提交，待审核', icon: 'none' })
  commentText.value = ''
}

onLoad((options) => {
  itemId = Number(options.id || 0)
  if (!itemId) {
    uni.showToast({ title: '缺少项目 ID', icon: 'none' })
    return
  }
  load()
})

onUnload(() => {
  if (audioCtx) {
    audioCtx.destroy()
    audioCtx = null
  }
})
</script>

<style>
.page { background: #f5f3ef; min-height: 100vh; padding-bottom: 30px; }
.cover { width: 100%; height: 220px; display: block; background: #e9e4dc; }
.head { background: #fff; padding: 14px; border-radius: 0 0 12px 12px; }
.title { font-size: 19px; font-weight: 600; margin-bottom: 8px; }
.tags { display: flex; gap: 6px; margin-bottom: 10px; }
.chip { font-size: 11px; padding: 2px 8px; border-radius: 9px; background: #f0ece5; color: #6b6259; }
.chip.ghost { background: #fff; border: 1px solid #e7e1d8; }
.summary { font-size: 13px; color: #4a423a; line-height: 1.7; margin-bottom: 12px; }
.actions { display: flex; gap: 10px; }
.act { margin: 0; font-size: 12px; background: #f0ece5; color: #5b5248; border-radius: 14px; }
.act.on { background: #8c2f22; color: #fff; }
.block { background: #fff; margin: 12px 0; padding: 14px; border-radius: 12px; }
.block-title { font-size: 15px; font-weight: 600; margin-bottom: 12px; }
.node { padding: 10px 0 10px 12px; border-left: 2px solid #8c2f22; margin-bottom: 10px; }
.node-year { font-size: 12px; color: #8c2f22; margin-bottom: 4px; }
.node-title { font-size: 14px; font-weight: 600; margin-bottom: 4px; }
.node-desc { font-size: 12px; color: #6b6259; line-height: 1.6; }
.gallery { display: flex; flex-wrap: wrap; gap: 8px; }
.gallery-img { width: 31%; height: 86px; border-radius: 6px; background: #e9e4dc; }
.audio-row { display: flex; align-items: center; gap: 12px; }
.audio-tip { font-size: 12px; color: #9a9188; }
.video { width: 100%; height: 430px; border-radius: 8px; background: #000; }
.comment-input {
  width: 100%; height: 70px; background: #f7f5f1; border-radius: 8px;
  padding: 10px; font-size: 13px; margin-bottom: 10px;
}
.submit { margin: 0 0 12px; background: #8c2f22; color: #fff; font-size: 13px; border-radius: 14px; }
.comment { border-top: 1px dashed #e7e1d8; padding: 10px 0; }
.comment-head { font-size: 12px; color: #9a9188; margin-bottom: 4px; }
.comment-body { font-size: 13px; line-height: 1.6; }
.tip { text-align: center; color: #9a9188; font-size: 12px; padding: 16px 0; }
</style>
