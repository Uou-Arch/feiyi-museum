<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import request from '@/utils/request'

const list = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const keyword = ref('')
const statusFilter = ref('')
const loading = ref(false)

const dialogVisible = ref(false)
const dialogMode = ref('create')
const saving = ref(false)
const form = reactive({
  id: null, item_code: '', title: '', category: '', level: '待核实',
  region: '广东中山', summary: '', source_note: '', cover_path: '', sort_no: 100
})

async function load() {
  loading.value = true
  try {
    const data = await request.get('/admin/heritage-items', {
      params: { page: page.value, pageSize: pageSize.value, keyword: keyword.value, status: statusFilter.value }
    })
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

function openCreate() {
  dialogMode.value = 'create'
  Object.assign(form, {
    id: null, item_code: '', title: '', category: '', level: '待核实',
    region: '广东中山', summary: '', source_note: '', cover_path: '', sort_no: 100
  })
  dialogVisible.value = true
}

function openEdit(row) {
  dialogMode.value = 'edit'
  Object.assign(form, {
    id: row.id, item_code: row.item_code, title: row.title, category: row.category,
    level: row.level, region: row.region, summary: row.summary || '',
    source_note: row.source_note || '', cover_path: row.cover_path || '', sort_no: row.sort_no
  })
  dialogVisible.value = true
}

async function save() {
  if (!form.title.trim()) return ElMessage.warning('项目名称不能为空')
  if (!form.category.trim()) return ElMessage.warning('类别不能为空')
  saving.value = true
  try {
    if (dialogMode.value === 'create') {
      await request.post('/admin/heritage-items', { ...form })
      ElMessage.success('已创建，默认为草稿状态')
    } else {
      const { item_code, id, ...rest } = form
      await request.put(`/admin/heritage-items/${id}`, rest)
      ElMessage.success('已保存')
    }
    dialogVisible.value = false
    load()
  } finally {
    saving.value = false
  }
}

async function toggleStatus(row) {
  const next = row.status === 1 ? 0 : 1
  await request.patch(`/admin/heritage-items/${row.id}/status`, { status: next })
  ElMessage.success(next === 1 ? '已上架' : '已下架')
  load()
}

async function remove(row) {
  await ElMessageBox.confirm(`确定删除《${row.title}》吗？删除后前台不可见（软删除）。`, '删除确认', { type: 'warning' })
  await request.delete(`/admin/heritage-items/${row.id}`)
  ElMessage.success('已删除')
  load()
}

onMounted(load)
</script>

<template>
  <div>
    <div class="toolbar">
      <el-input v-model="keyword" placeholder="项目名称 / 编号" clearable style="width: 220px" @keyup.enter="load" />
      <el-select v-model="statusFilter" placeholder="全部状态" clearable style="width: 140px" @change="load">
        <el-option label="草稿/下架" :value="0" />
        <el-option label="已上架" :value="1" />
      </el-select>
      <el-button type="primary" @click="load">查询</el-button>
      <div style="flex: 1" />
      <el-button type="primary" :icon="'Plus'" @click="openCreate">新建项目</el-button>
    </div>

    <el-table v-loading="loading" :data="list" stripe border>
      <el-table-column prop="item_code" label="编号" width="90" />
      <el-table-column prop="title" label="项目名称" min-width="180" />
      <el-table-column prop="category" label="类别" width="110" />
      <el-table-column prop="level" label="级别" width="100" />
      <el-table-column label="状态" width="90">
        <template #default="{ row }">
          <el-tag :type="row.status === 1 ? 'success' : 'info'" size="small">
            {{ row.status === 1 ? '已上架' : '未上架' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="view_count" label="浏览" width="80" />
      <el-table-column prop="favorite_count" label="收藏" width="80" />
      <el-table-column prop="comment_count" label="评论" width="80" />
      <el-table-column prop="sort_no" label="排序" width="80" />
      <el-table-column label="操作" width="230" fixed="right">
        <template #default="{ row }">
          <el-button text type="primary" size="small" @click="openEdit(row)">编辑</el-button>
          <el-button text size="small" @click="toggleStatus(row)">{{ row.status === 1 ? '下架' : '上架' }}</el-button>
          <el-button text type="danger" size="small" @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <div class="pager">
      <el-pagination
        v-model:current-page="page"
        v-model:page-size="pageSize"
        :total="total"
        :page-sizes="[10, 20, 50]"
        layout="total, sizes, prev, pager, next"
        background
        @current-change="load"
        @size-change="load"
      />
    </div>

    <el-dialog v-model="dialogVisible" :title="dialogMode === 'create' ? '新建项目' : '编辑项目'" width="620px">
      <el-form :model="form" label-width="90px">
        <el-form-item label="项目编号" required>
          <el-input v-model="form.item_code" :disabled="dialogMode === 'edit'" placeholder="H006，创建后不可修改" />
        </el-form-item>
        <el-form-item label="项目名称" required>
          <el-input v-model="form.title" maxlength="80" show-word-limit />
        </el-form-item>
        <el-form-item label="类别" required>
          <el-input v-model="form.category" placeholder="传统舞蹈 / 民俗 / 传统技艺" />
        </el-form-item>
        <el-form-item label="级别">
          <el-input v-model="form.level" placeholder="待核实" />
        </el-form-item>
        <el-form-item label="地区">
          <el-input v-model="form.region" />
        </el-form-item>
        <el-form-item label="简介">
          <el-input v-model="form.summary" type="textarea" :rows="4" maxlength="600" show-word-limit />
        </el-form-item>
        <el-form-item label="来源说明">
          <el-input v-model="form.source_note" type="textarea" :rows="2" maxlength="600" placeholder="资料来源、核实情况" />
        </el-form-item>
        <el-form-item label="封面路径">
          <el-input v-model="form.cover_path" placeholder="H001/封面.jpg（先到素材管理上传）" />
        </el-form-item>
        <el-form-item label="排序号">
          <el-input-number v-model="form.sort_no" :min="0" :max="9999" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="save">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.toolbar { display: flex; gap: 10px; align-items: center; margin-bottom: 14px; flex-wrap: wrap; }
.pager { display: flex; justify-content: flex-end; margin-top: 14px; }
</style>
