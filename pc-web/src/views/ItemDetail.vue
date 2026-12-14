<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import request from '@/utils/request'
import { useUserStore } from '@/stores/user'

const route = useRoute()
const router = useRouter()
const store = useUserStore()

const item = ref(null)
const media = ref([])
const nodes = ref([])
const comments = ref([])
const commentText = ref('')
const loading = ref(true)
const submitting = ref(false)

const cover = computed(() => media.value.find((m) => m.media_role === 'cover'))
const gallery = computed(() => media.value.filter((m) => m.media_role === 'gallery'))
const narration = computed(() => media.value.find((m) => m.media_role === 'narration'))
const avatarVideo = computed(() => media.value.find((m) => m.media_role === 'avatar_video'))
const avatarFrame = computed(() => media.value.find((m) => m.media_role === 'avatar_frame'))

async function loadAll() {
  loading.value = true
  const id = route.params.id
  try {
    const [detail, mediaRes, timelineRes, commentRes] = await Promise.all([
      request.get(`/heritage-items/${id}`),
      request.get(`/heritage-items/${id}/media`),
      request.get(`/heritage-items/${id}/timeline`),
      request.get(`/heritage-items/${id}/comments`, { params: { page: 1, pageSize: 20 } })
    ])
    item.value = detail
    media.value = mediaRes.list
    nodes.value = timelineRes.list
    comments.value = commentRes.list
  } finally {
    loading.value = false
  }
  // 记录浏览：同一天同一项目后端只计一次，重复调用无害
  if (store.isLogin) request.post(`/heritage-items/${id}/view`).catch(() => {})
}

onMounted(loadAll)
watch(() => route.params.id, loadAll)

async function toggle(kind) {
  if (!store.isLogin) {
    return router.push({ path: '/login', query: { redirect: route.fullPath } })
  }
  const id = route.params.id
  const isFav = kind === 'favorite'
  const active = isFav ? item.value.hasFavorite : item.value.hasLike
  const url = `/heritage-items/${id}/${isFav ? 'favorite' : 'like'}`
  const res = active ? await request.delete(url) : await request.post(url)
  if (isFav) item.value.hasFavorite = res.active
  else item.value.hasLike = res.active
  item.value.favorite_count = res.favoriteCount
  item.value.like_count = res.likeCount
}

async function sendComment() {
  if (!store.isLogin) {
    return router.push({ path: '/login', query: { redirect: route.fullPath } })
  }
  if (!commentText.value.trim()) return ElMessage.warning('评论内容不能为空')
  submitting.value = true
  try {
    await request.post(`/heritage-items/${route.params.id}/comments`, { content: commentText.value })
    ElMessage.success('已提交，审核通过后展示')
    commentText.value = ''
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <el-skeleton v-if="loading" :rows="10" animated />

  <div v-else-if="item">
    <el-breadcrumb separator="/">
      <el-breadcrumb-item :to="{ path: '/' }">项目总览</el-breadcrumb-item>
      <el-breadcrumb-item>{{ item.title }}</el-breadcrumb-item>
    </el-breadcrumb>

    <!-- 头图 + 基本信息 -->
    <section class="banner">
      <div class="banner-img">
        <img :src="item.cover_url || cover?.url" :alt="item.title" />
        <span class="ai-badge">AI 生成</span>
      </div>
      <div class="banner-info">
        <h1>{{ item.title }}</h1>
        <div class="lines">
          <p><b>编号：</b>{{ item.item_code }}</p>
          <p><b>类别：</b>{{ item.category }}</p>
          <p><b>级别：</b>{{ item.level }}<el-tag size="small" type="warning" effect="plain" style="margin-left:6px">待核实</el-tag></p>
          <p><b>地区：</b>{{ item.region }}</p>
          <p v-if="item.source_note"><b>来源：</b>{{ item.source_note }}</p>
        </div>
        <p class="summary">{{ item.summary }}</p>
        <div class="actions">
          <el-button
            :type="item.hasFavorite ? 'danger' : 'default'"
            :icon="item.hasFavorite ? 'StarFilled' : 'Star'"
            @click="toggle('favorite')"
          >
            {{ item.hasFavorite ? '已收藏' : '收藏' }} {{ item.favorite_count }}
          </el-button>
          <el-button :type="item.hasLike ? 'primary' : 'default'" @click="toggle('like')">
            {{ item.hasLike ? '已点赞' : '点赞' }} {{ item.like_count }}
          </el-button>
          <span class="views">浏览 {{ item.view_count }}</span>
        </div>
      </div>
    </section>

    <!-- 时间轴 -->
    <el-card class="block" shadow="never">
      <template #header><b>历史沿革</b>　<small>共 {{ nodes.length }} 个节点</small></template>
      <el-timeline v-if="nodes.length">
        <el-timeline-item
          v-for="node in nodes"
          :key="node.id"
          :timestamp="node.year_label"
          placement="top"
          color="#8c2f22"
        >
          <div class="node-title">{{ node.title }}</div>
          <p class="node-desc">{{ node.description }}</p>
          <el-tag v-if="node.verify_status === '待核实'" size="small" type="info">年代待核实</el-tag>
        </el-timeline-item>
      </el-timeline>
      <el-empty v-else description="暂无时间轴数据" />
    </el-card>

    <!-- 图集 -->
    <el-card class="block" shadow="never">
      <template #header><b>影像资料</b>　<small>AI 生成，仅用于教学演示</small></template>
      <el-row :gutter="14">
        <el-col v-for="img in gallery" :key="img.id" :xs="12" :sm="8" :md="6">
          <div class="gallery-item">
            <el-image
              :src="img.url"
              :preview-src-list="gallery.map((g) => g.url)"
              :initial-index="gallery.findIndex((g) => g.id === img.id)"
              fit="cover"
              preview-teleported
            />
            <span v-if="img.aiLabel" class="ai-badge">{{ img.aiLabel }}</span>
          </div>
        </el-col>
      </el-row>
    </el-card>

    <!-- 讲解：音频 + 数字人 -->
    <el-card class="block" shadow="never">
      <template #header><b>AI 讲解</b>　<small>语音由 AI 合成，数字人形象由 AI 生成</small></template>
      <el-row :gutter="24">
        <el-col :xs="24" :md="12">
          <div class="player">
            <div class="player-title">语音讲解</div>
            <audio v-if="narration" :src="narration.url" controls style="width: 100%" />
            <el-empty v-else :image-size="60" description="暂无语音" />
            <p v-if="narration" class="player-note">时长 {{ narration.duration || '约 55 秒' }}　<span class="ai-badge-inline">AI 合成</span></p>
          </div>
        </el-col>
        <el-col :xs="24" :md="12">
          <div class="player">
            <div class="player-title">数字人导览</div>
            <video
              v-if="avatarVideo"
              :src="avatarVideo.url"
              :poster="avatarFrame?.url"
              controls
              playsinline
              style="width: 100%; border-radius: 6px"
            />
            <el-empty v-else :image-size="60" description="暂无视频" />
          </div>
        </el-col>
      </el-row>
    </el-card>

    <!-- 评论 -->
    <el-card class="block" shadow="never">
      <template #header><b>观众留言</b>　<small>提交后需管理员审核</small></template>
      <div class="comment-form">
        <el-input
          v-model="commentText"
          type="textarea"
          :rows="3"
          maxlength="300"
          show-word-limit
          placeholder="说说你的感受（不支持链接与联系方式）"
        />
        <el-button type="primary" :loading="submitting" style="margin-top: 10px" @click="sendComment">
          提交评论
        </el-button>
      </div>
      <el-divider />
      <div v-if="comments.length">
        <div v-for="c in comments" :key="c.id" class="comment-item">
          <div class="comment-head">
            <b>{{ c.nickname }}</b>
            <span>{{ c.created_at?.slice(0, 16).replace('T', ' ') }}</span>
          </div>
          <p>{{ c.content }}</p>
        </div>
      </div>
      <el-empty v-else :image-size="60" description="还没有通过审核的留言" />
    </el-card>
  </div>
</template>

<style scoped>
.banner { display: flex; gap: 28px; background: #fff; padding: 24px; border-radius: 10px; margin: 16px 0 20px; }
.banner-img { position: relative; width: 380px; flex: 0 0 380px; aspect-ratio: 4 / 3; border-radius: 8px; overflow: hidden; background: #eee; }
.banner-img img { width: 100%; height: 100%; object-fit: cover; }
.banner-info { flex: 1; }
.banner-info h1 { margin: 0 0 14px; font-size: 26px; letter-spacing: 2px; }
.lines p { margin: 4px 0; font-size: 14px; color: #5b5248; }
.summary { margin: 14px 0; font-size: 14px; line-height: 1.8; color: #4a423a; }
.actions { display: flex; align-items: center; gap: 12px; margin-top: 10px; }
.views { font-size: 13px; color: #9a9188; }
.block { margin-bottom: 20px; border-radius: 10px; }
.node-title { font-weight: 600; margin-bottom: 4px; }
.node-desc { margin: 0 0 6px; font-size: 13px; color: #6b6259; line-height: 1.7; }
.gallery-item { position: relative; margin-bottom: 14px; aspect-ratio: 4 / 3; border-radius: 6px; overflow: hidden; }
.gallery-item :deep(.el-image) { width: 100%; height: 100%; }
.player { padding: 4px 0; }
.player-title { font-weight: 600; margin-bottom: 10px; }
.player-note { font-size: 12px; color: #9a9188; }
.ai-badge-inline { background: #f0ece5; padding: 1px 6px; border-radius: 8px; }
.comment-item { padding: 12px 0; border-bottom: 1px dashed #e7e1d8; }
.comment-head { display: flex; justify-content: space-between; font-size: 13px; color: #9a9188; margin-bottom: 6px; }
.comment-item p { margin: 0; font-size: 14px; line-height: 1.7; }
@media (max-width: 900px) {
  .banner { flex-direction: column; }
  .banner-img { width: 100%; flex: none; }
}
</style>
