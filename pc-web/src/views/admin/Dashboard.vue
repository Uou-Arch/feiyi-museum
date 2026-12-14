<script setup>
import { ref, onMounted, onBeforeUnmount, nextTick } from 'vue'
import * as echarts from 'echarts'
import request from '@/utils/request'

const overview = ref(null)
const days = ref(7)
const chartRef = ref(null)
let chart = null

function lastDays(n) {
  const arr = []
  const today = new Date()
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(today.getDate() - i)
    arr.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`)
  }
  return arr
}

function seriesFrom(rows, labels) {
  const map = new Map(rows.map((r) => [String(r.date).slice(0, 10), Number(r.count)]))
  return labels.map((d) => map.get(d) || 0)
}

async function loadTrend() {
  const labels = lastDays(days.value)
  const data = await request.get('/admin/stats/trend', { params: { days: days.value } })
  const option = {
    tooltip: { trigger: 'axis' },
    legend: { data: ['浏览', '评论', '收藏'], top: 0 },
    grid: { left: 40, right: 20, top: 40, bottom: 30 },
    xAxis: { type: 'category', data: labels.map((d) => d.slice(5)) },
    yAxis: { type: 'value', minInterval: 1 },
    series: [
      { name: '浏览', type: 'line', smooth: true, data: seriesFrom(data.views, labels), itemStyle: { color: '#8c2f22' } },
      { name: '评论', type: 'line', smooth: true, data: seriesFrom(data.comments, labels), itemStyle: { color: '#c98b3a' } },
      { name: '收藏', type: 'line', smooth: true, data: seriesFrom(data.favorites, labels), itemStyle: { color: '#6b8e6b' } }
    ]
  }
  if (!chart && chartRef.value) chart = echarts.init(chartRef.value)
  chart?.setOption(option)
}

async function loadOverview() {
  overview.value = await request.get('/admin/stats/overview')
}

async function loadAll() {
  await loadOverview()
  await nextTick()
  await loadTrend()
}

function resize() {
  chart?.resize()
}

onMounted(() => {
  loadAll()
  window.addEventListener('resize', resize)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', resize)
  chart?.dispose()
  chart = null
})
</script>

<template>
  <div>
    <el-row :gutter="16">
      <el-col :xs="12" :md="6">
        <el-card class="stat" shadow="hover">
          <div class="stat-label">非遗项目</div>
          <div class="stat-value">{{ overview?.items.total ?? '-' }}</div>
          <div class="stat-sub">已上架 {{ overview?.items.published ?? 0 }} · 已删除 {{ overview?.items.deleted ?? 0 }}</div>
        </el-card>
      </el-col>
      <el-col :xs="12" :md="6">
        <el-card class="stat" shadow="hover">
          <div class="stat-label">累计浏览</div>
          <div class="stat-value">{{ overview?.totals.views ?? '-' }}</div>
          <div class="stat-sub">收藏 {{ overview?.totals.favorites ?? 0 }}</div>
        </el-card>
      </el-col>
      <el-col :xs="12" :md="6">
        <el-card class="stat" shadow="hover">
          <div class="stat-label">评论总数</div>
          <div class="stat-value">{{ overview?.totals.comments ?? '-' }}</div>
          <div class="stat-sub">全部用户 {{ overview?.users ?? 0 }} 人</div>
        </el-card>
      </el-col>
      <el-col :xs="12" :md="6">
        <el-card class="stat alert" shadow="hover" @click="$router.push('/admin/comments')">
          <div class="stat-label">待审核评论</div>
          <div class="stat-value">{{ overview?.pendingComments ?? '-' }}</div>
          <div class="stat-sub">点击进入审核队列</div>
        </el-card>
      </el-col>
    </el-row>

    <el-card class="chart-card" shadow="never">
      <template #header>
        <div class="chart-head">
          <b>数据趋势</b>
          <el-radio-group v-model="days" size="small" @change="loadTrend">
            <el-radio-button :label="7">近 7 天</el-radio-button>
            <el-radio-button :label="30">近 30 天</el-radio-button>
          </el-radio-group>
        </div>
      </template>
      <div ref="chartRef" class="chart" />
    </el-card>
  </div>
</template>

<style scoped>
.stat { margin-bottom: 16px; border-radius: 8px; }
.stat-label { font-size: 13px; color: #9a9188; }
.stat-value { font-size: 30px; font-weight: 600; margin: 6px 0 4px; }
.stat-sub { font-size: 12px; color: #9a9188; }
.alert { border-left: 3px solid #c98b3a; cursor: pointer; }
.chart-card { border-radius: 8px; }
.chart-head { display: flex; justify-content: space-between; align-items: center; }
.chart { height: 340px; }
</style>
