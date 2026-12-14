<script setup>
import { ref, onMounted } from 'vue'
import request from '@/utils/request'

const list = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const action = ref('')
const loading = ref(false)

const actions = [
  'item.create', 'item.update', 'item.status', 'item.remove',
  'timeline.create', 'timeline.update', 'timeline.remove', 'timeline.sort',
  'media.create', 'media.update', 'media.remove',
  'comment.audit'
]

async function load() {
  loading.value = true
  try {
    const data = await request.get('/admin/audit-logs', {
      params: { page: page.value, pageSize: pageSize.value, action: action.value }
    })
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<template>
  <div>
    <div class="toolbar">
      <el-select v-model="action" placeholder="全部操作类型" clearable style="width: 220px" @change="load">
        <el-option v-for="a in actions" :key="a" :label="a" :value="a" />
      </el-select>
      <el-button type="primary" @click="load">查询</el-button>
      <span class="hint">日志只读，用于答辩时说明“谁在什么时候改了什么”</span>
    </div>

    <el-table v-loading="loading" :data="list" border stripe>
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="action" label="操作" width="150" />
      <el-table-column prop="target_type" label="对象类型" width="130" />
      <el-table-column prop="target_id" label="对象 ID" width="90" />
      <el-table-column prop="detail" label="详情" min-width="240" show-overflow-tooltip />
      <el-table-column label="操作人" width="130">
        <template #default="{ row }">{{ row.nickname || '系统' }}</template>
      </el-table-column>
      <el-table-column label="时间" width="170">
        <template #default="{ row }">{{ row.created_at?.slice(0, 19).replace('T', ' ') }}</template>
      </el-table-column>
    </el-table>

    <div class="pager">
      <el-pagination
        v-model:current-page="page"
        v-model:page-size="pageSize"
        :total="total"
        :page-sizes="[20, 50]"
        layout="total, sizes, prev, pager, next"
        background
        @current-change="load"
        @size-change="load"
      />
    </div>
  </div>
</template>

<style scoped>
.toolbar { display: flex; gap: 10px; align-items: center; margin-bottom: 14px; }
.hint { font-size: 12px; color: #9a9188; margin-left: auto; }
.pager { display: flex; justify-content: flex-end; margin-top: 14px; }
</style>
