<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import request from '@/utils/request'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const store = useUserStore()

const tab = ref('favorite')
const favorites = ref([])
const likes = ref([])
const myComments = ref([])
const views = ref([])
const loading = ref(false)

const statusText = { 0: '待审核', 1: '已通过', 2: '已驳回' }
const statusType = { 0: 'warning', 1: 'success', 2: 'danger' }

async function loadAll() {
  loading.value = true
  try {
    const [f, l, c, v] = await Promise.all([
      request.get('/me/favorites', { params: { type: 'favorite', page: 1, pageSize: 50 } }),
      request.get('/me/favorites', { params: { type: 'like', page: 1, pageSize: 50 } }),
      request.get('/me/comments', { params: { page: 1, pageSize: 50 } }),
      request.get('/me/recent-views')
    ])
    favorites.value = f.list
    likes.value = l.list
    myComments.value = c.list
    views.value = v.list
  } finally {
    loading.value = false
  }
}

async function removeComment(row) {
  await ElMessageBox.confirm('确定删除这条评论吗？', '提示', { type: 'warning' })
  await request.delete(`/me/comments/${row.id}`)
  ElMessage.success('已删除')
  loadAll()
}

onMounted(loadAll)
</script>

<template>
  <div>
    <el-page-header content="个人中心" @back="router.push('/')" />
    <div class="info">
      <el-avatar :size="52">{{ store.displayName.slice(0, 1) }}</el-avatar>
      <div>
        <div class="name">{{ store.displayName }}</div>
        <div class="sub">
          用户名 {{ store.userInfo?.username }}　角色 {{ store.isAdmin ? '管理员' : '普通用户' }}
          <span v-if="store.userInfo?.phone">　手机 {{ store.userInfo.phone }}</span>
        </div>
      </div>
    </div>

    <el-tabs v-model="tab">
      <el-tab-pane :label="`我的收藏 (${favorites.length})`" name="favorite">
        <el-row :gutter="16">
          <el-col v-for="row in favorites" :key="row.id" :xs="24" :sm="12" :md="8">
            <el-card class="mini" shadow="hover" :body-style="{ padding: '0' }" @click="router.push(`/item/${row.id}`)">
              <img :src="row.cover_url" class="mini-cover" />
              <div class="mini-body">
                <div class="mini-title">{{ row.title }}</div>
                <div class="mini-sub">{{ row.category }} · {{ row.level }}</div>
              </div>
            </el-card>
          </el-col>
        </el-row>
        <el-empty v-if="!favorites.length" :image-size="70" description="还没有收藏" />
      </el-tab-pane>

      <el-tab-pane :label="`我的点赞 (${likes.length})`" name="like">
        <el-row :gutter="16">
          <el-col v-for="row in likes" :key="row.id" :xs="24" :sm="12" :md="8">
            <el-card class="mini" shadow="hover" :body-style="{ padding: '0' }" @click="router.push(`/item/${row.id}`)">
              <img :src="row.cover_url" class="mini-cover" />
              <div class="mini-body">
                <div class="mini-title">{{ row.title }}</div>
                <div class="mini-sub">{{ row.category }} · {{ row.level }}</div>
              </div>
            </el-card>
          </el-col>
        </el-row>
        <el-empty v-if="!likes.length" :image-size="70" description="还没有点赞" />
      </el-tab-pane>

      <el-tab-pane :label="`我的评论 (${myComments.length})`" name="comment">
        <el-table v-loading="loading" :data="myComments" stripe>
          <el-table-column prop="title" label="所属项目" width="200" />
          <el-table-column prop="content" label="评论内容" show-overflow-tooltip />
          <el-table-column label="状态" width="110">
            <template #default="{ row }">
              <el-tag :type="statusType[row.status]" size="small">{{ statusText[row.status] }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="audit_remark" label="审核意见" width="200" show-overflow-tooltip />
          <el-table-column label="提交时间" width="170">
            <template #default="{ row }">{{ row.created_at?.slice(0, 16).replace('T', ' ') }}</template>
          </el-table-column>
          <el-table-column label="操作" width="90">
            <template #default="{ row }">
              <el-button text type="danger" size="small" @click="removeComment(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-tab-pane>

      <el-tab-pane :label="`最近浏览 (${views.length})`" name="view">
        <el-timeline>
          <el-timeline-item v-for="row in views" :key="row.id" :timestamp="row.viewed_at?.slice(0, 16).replace('T', ' ')" placement="top">
            <el-link type="primary" @click="router.push(`/item/${row.id}`)">{{ row.title }}</el-link>
            <span class="mini-sub">　{{ row.category }}</span>
          </el-timeline-item>
        </el-timeline>
        <el-empty v-if="!views.length" :image-size="70" description="暂无浏览记录" />
      </el-tab-pane>
    </el-tabs>
  </div>
</template>

<style scoped>
.info { display: flex; align-items: center; gap: 16px; padding: 20px 0 12px; }
.name { font-size: 18px; font-weight: 600; }
.sub { font-size: 13px; color: #9a9188; margin-top: 4px; }
.mini { margin-bottom: 16px; cursor: pointer; border-radius: 8px; overflow: hidden; }
.mini-cover { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; display: block; background: #eee; }
.mini-body { padding: 10px 12px 12px; }
.mini-title { font-weight: 600; margin-bottom: 4px; }
.mini-sub { font-size: 12px; color: #9a9188; }
</style>
