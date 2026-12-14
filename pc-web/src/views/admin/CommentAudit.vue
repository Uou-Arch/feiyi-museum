<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import request from '@/utils/request'

const status = ref(0)
const list = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const loading = ref(false)

const rejectVisible = ref(false)
const rejectTarget = ref(null)
const rejectRemark = ref('')
const acting = ref(false)

const statusText = { 0: '待审核', 1: '已通过', 2: '已驳回' }

async function load() {
  loading.value = true
  try {
    const data = await request.get('/admin/comments', {
      params: { status: status.value, page: page.value, pageSize: pageSize.value }
    })
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

function onTabChange() {
  page.value = 1
  load()
}

async function pass(row) {
  acting.value = true
  try {
    await request.patch(`/admin/comments/${row.id}/audit`, { status: 1, remark: '内容正常' })
    ElMessage.success('已通过，前台立即可见')
    load()
  } finally {
    acting.value = false
  }
}

function openReject(row) {
  rejectTarget.value = row
  rejectRemark.value = ''
  rejectVisible.value = true
}

async function confirmReject() {
  if (rejectRemark.value.trim().length < 2) {
    return ElMessage.warning('驳回原因至少 2 个字')
  }
  acting.value = true
  try {
    await request.patch(`/admin/comments/${rejectTarget.value.id}/audit`, {
      status: 2,
      remark: rejectRemark.value.trim()
    })
    ElMessage.success('已驳回')
    rejectVisible.value = false
    load()
  } finally {
    acting.value = false
  }
}

onMounted(load)
</script>

<template>
  <div>
    <el-tabs v-model="status" @tab-change="onTabChange">
      <el-tab-pane label="待审核" :name="0" />
      <el-tab-pane label="已通过" :name="1" />
      <el-tab-pane label="已驳回" :name="2" />
    </el-tabs>

    <el-table v-loading="loading" :data="list" border stripe>
      <el-table-column label="所属项目" width="170">
        <template #default="{ row }">{{ row.item_title }}</template>
      </el-table-column>
      <el-table-column label="提交人" width="140">
        <template #default="{ row }">{{ row.nickname || row.username }}</template>
      </el-table-column>
      <el-table-column prop="content" label="评论内容" min-width="260" show-overflow-tooltip />
      <el-table-column label="状态" width="100">
        <template #default="{ row }">
          <el-tag :type="row.status === 1 ? 'success' : row.status === 2 ? 'danger' : 'warning'" size="small">
            {{ statusText[row.status] }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="audit_remark" label="审核意见" width="180" show-overflow-tooltip />
      <el-table-column label="提交时间" width="160">
        <template #default="{ row }">{{ row.created_at?.slice(0, 16).replace('T', ' ') }}</template>
      </el-table-column>
      <el-table-column v-if="status === 0" label="操作" width="150" fixed="right">
        <template #default="{ row }">
          <el-button text type="success" size="small" :loading="acting" @click="pass(row)">通过</el-button>
          <el-button text type="danger" size="small" @click="openReject(row)">驳回</el-button>
        </template>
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

    <el-dialog v-model="rejectVisible" title="驳回评论" width="480px">
      <p class="target">评论内容：{{ rejectTarget?.content }}</p>
      <el-input v-model="rejectRemark" type="textarea" :rows="3" maxlength="200" show-word-limit placeholder="填写驳回原因（至少 2 个字），用户可在“我的评论”中看到" />
      <template #footer>
        <el-button @click="rejectVisible = false">取消</el-button>
        <el-button type="danger" :loading="acting" @click="confirmReject">确认驳回</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.pager { display: flex; justify-content: flex-end; margin-top: 14px; }
.target { font-size: 13px; color: #6b6259; margin: 0 0 10px; line-height: 1.6; }
</style>
