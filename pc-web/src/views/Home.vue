<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import request from '@/utils/request'

const router = useRouter()
const list = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = 9
const keyword = ref('')
const category = ref('')
const loading = ref(false)

const categories = ['传统舞蹈', '民俗', '传统技艺']

async function load() {
  loading.value = true
  try {
    const data = await request.get('/heritage-items', {
      params: { page: page.value, pageSize, keyword: keyword.value, category: category.value }
    })
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

function onSearch() {
  page.value = 1
  load()
}

function resetCategory() {
  category.value = ''
  onSearch()
}

onMounted(load)
</script>

<template>
  <div>
    <section class="hero">
      <h1>香山遗韵 · 数字非遗馆</h1>
      <p>五个中山本地非遗项目，配 AI 生成的图像、语音讲解与数字人导览</p>
    </section>

    <div class="toolbar">
      <el-input
        v-model="keyword"
        placeholder="搜索项目名称或简介"
        clearable
        style="max-width: 320px"
        @keyup.enter="onSearch"
        @clear="onSearch"
      />
      <el-button type="primary" @click="onSearch">搜索</el-button>
      <el-divider direction="vertical" />
      <el-radio-group v-model="category" @change="onSearch">
        <el-radio-button label="">全部</el-radio-button>
        <el-radio-button v-for="c in categories" :key="c" :label="c">{{ c }}</el-radio-button>
      </el-radio-group>
      <el-button v-if="category" text @click="resetCategory">清空筛选</el-button>
    </div>

    <el-skeleton v-if="loading" :rows="6" animated />

    <el-empty v-else-if="!list.length" description="没有找到项目" />

    <el-row v-else :gutter="20">
      <el-col v-for="item in list" :key="item.id" :xs="24" :sm="12" :md="8">
        <el-card class="card" shadow="hover" :body-style="{ padding: 0 }" @click="router.push(`/item/${item.id}`)">
          <div class="cover">
            <img :src="item.cover_url" :alt="item.title" />
            <span class="ai-badge">AI 生成</span>
          </div>
          <div class="meta">
            <div class="title">{{ item.title }}</div>
            <div class="tags">
              <el-tag size="small" type="info">{{ item.category }}</el-tag>
              <el-tag size="small" effect="plain">{{ item.level }}</el-tag>
              <span class="region">{{ item.region }}</span>
            </div>
            <p class="summary">{{ item.summary }}</p>
            <div class="stats">
              <span>浏览 {{ item.view_count }}</span>
              <span>收藏 {{ item.favorite_count }}</span>
              <span>评论 {{ item.comment_count }}</span>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <div class="pager">
      <el-pagination
        v-model:current-page="page"
        :page-size="pageSize"
        :total="total"
        layout="prev, pager, next, total"
        background
        @current-change="load"
      />
    </div>
  </div>
</template>

<style scoped>
.hero {
  padding: 36px 32px;
  margin-bottom: 24px;
  border-radius: 10px;
  background: linear-gradient(120deg, #2f2a26, #5c4a3d);
  color: #f3ede4;
}
.hero h1 { margin: 0 0 10px; font-size: 28px; letter-spacing: 3px; }
.hero p { margin: 0; color: #d6cab9; }
.toolbar { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; flex-wrap: wrap; }
.card { margin-bottom: 20px; cursor: pointer; border-radius: 8px; overflow: hidden; }
.cover { position: relative; aspect-ratio: 4 / 3; background: #e9e4dc; }
.cover img { width: 100%; height: 100%; object-fit: cover; display: block; }
.meta { padding: 14px 16px 16px; }
.title { font-size: 17px; font-weight: 600; margin-bottom: 8px; }
.tags { display: flex; align-items: center; gap: 6px; margin-bottom: 8px; }
.region { font-size: 12px; color: #9a9188; }
.summary {
  margin: 0 0 10px;
  font-size: 13px;
  line-height: 1.6;
  color: #6b6259;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.stats { display: flex; gap: 14px; font-size: 12px; color: #9a9188; }
.pager { display: flex; justify-content: center; margin-top: 12px; }
</style>
