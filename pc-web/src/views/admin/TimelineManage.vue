<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import request from '@/utils/request'

const items = ref([])
const currentId = ref(null)
const nodes = ref([])
const loading = ref(false)

const dialogVisible = ref(false)
const dialogMode = ref('create')
const saving = ref(false)
const form = reactive({ id: null, year_label: '', title: '', description: '', media_path: '', sort_no: 10 })

async function loadItems() {
  const data = await request.get('/admin/heritage-items', { params: { page: 1, pageSize: 50 } })
  items.value = data.list
  if (!currentId.value && items.value.length) {
    currentId.value = items.value[0].id
    await loadNodes()
  }
}

async function loadNodes() {
  if (!currentId.value) return
  loading.value = true
  try {
    const data = await request.get(`/admin/heritage-items/${currentId.value}/timeline`)
    nodes.value = data.list
  } finally {
    loading.value = false
  }
}

function onItemChange() {
  loadNodes()
}

function openCreate() {
  if (!currentId.value) return ElMessage.warning('请先选择项目')
  dialogMode.value = 'create'
  Object.assign(form, {
    id: null, year_label: '', title: '', description: '', media_path: '',
    sort_no: nodes.value.length ? Math.max(...nodes.value.map((n) => n.sort_no)) + 10 : 10
  })
  dialogVisible.value = true
}

function openEdit(row) {
  dialogMode.value = 'edit'
  Object.assign(form, {
    id: row.id, year_label: row.year_label, title: row.title,
    description: row.description || '', media_path: row.media_path || '', sort_no: row.sort_no
  })
  dialogVisible.value = true
}

async function save() {
  if (!form.year_label.trim()) return ElMessage.warning('年代不能为空')
  if (!form.title.trim()) return ElMessage.warning('节点标题不能为空')
  saving.value = true
  try {
    if (dialogMode.value === 'create') {
      await request.post(`/admin/heritage-items/${currentId.value}/timeline`, { ...form })
      ElMessage.success('已新增节点')
    } else {
      const { id, ...rest } = form
      await request.put(`/admin/timeline-nodes/${id}`, rest)
      ElMessage.success('已保存')
    }
    dialogVisible.value = false
    loadNodes()
  } finally {
    saving.value = false
  }
}

async function remove(row) {
  await ElMessageBox.confirm(`确定删除节点「${row.year_label} ${row.title}」吗？`, '提示', { type: 'warning' })
  await request.delete(`/admin/timeline-nodes/${row.id}`)
  ElMessage.success('已删除')
  loadNodes()
}

async function move(index, delta) {
  const target = index + delta
  if (target < 0 || target >= nodes.value.length) return
  const arr = [...nodes.value]
  ;[arr[index], arr[target]] = [arr[target], arr[index]]
  nodes.value = arr
  await request.patch(`/admin/heritage-items/${currentId.value}/timeline/sort`, {
    ids: arr.map((n) => n.id)
  })
  ElMessage.success('顺序已保存')
  loadNodes()
}

onMounted(loadItems)
</script>

<template>
  <div>
    <div class="toolbar">
      <span>选择项目：</span>
      <el-select v-model="currentId" style="width: 260px" @change="onItemChange">
        <el-option v-for="it in items" :key="it.id" :label="`${it.item_code} ${it.title}`" :value="it.id" />
      </el-select>
      <el-button type="primary" :icon="'Plus'" @click="openCreate">新增节点</el-button>
      <span class="hint">共 {{ nodes.length }} 个节点，顺序即前台展示顺序</span>
    </div>

    <el-table v-loading="loading" :data="nodes" border stripe>
      <el-table-column prop="year_label" label="年代" width="140" />
      <el-table-column prop="title" label="节点标题" min-width="160" />
      <el-table-column prop="description" label="描述" show-overflow-tooltip />
      <el-table-column prop="media_path" label="配图路径" width="180" show-overflow-tooltip />
      <el-table-column prop="sort_no" label="排序" width="80" />
      <el-table-column label="调整" width="120">
        <template #default="{ $index }">
          <el-button text size="small" :disabled="$index === 0" @click="move($index, -1)">上移</el-button>
          <el-button text size="small" :disabled="$index === nodes.length - 1" @click="move($index, 1)">下移</el-button>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="140">
        <template #default="{ row }">
          <el-button text type="primary" size="small" @click="openEdit(row)">编辑</el-button>
          <el-button text type="danger" size="small" @click="remove(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="dialogVisible" :title="dialogMode === 'create' ? '新增时间节点' : '编辑时间节点'" width="580px">
      <el-form :model="form" label-width="90px">
        <el-form-item label="年代" required>
          <el-input v-model="form.year_label" placeholder="如：清代 · 乾隆年间 / 20 世纪 80 年代" />
        </el-form-item>
        <el-form-item label="节点标题" required>
          <el-input v-model="form.title" maxlength="80" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="form.description" type="textarea" :rows="4" maxlength="600" show-word-limit />
        </el-form-item>
        <el-form-item label="配图路径">
          <el-input v-model="form.media_path" placeholder="可留空；有图填 H001/图集/01.jpg" />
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
.hint { font-size: 12px; color: #9a9188; margin-left: auto; }
</style>
