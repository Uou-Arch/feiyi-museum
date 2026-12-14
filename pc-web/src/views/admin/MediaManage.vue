<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import request from '@/utils/request'

const ROLES = [
  { value: 'cover', label: '封面' },
  { value: 'gallery', label: '图集' },
  { value: 'narration', label: '讲解音频' },
  { value: 'avatar_frame', label: '数字人首帧' },
  { value: 'avatar_video', label: '数字人视频' }
]

const list = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const itemOptions = ref([])
const filterItem = ref('')
const filterRole = ref('')
const loading = ref(false)

const dialogVisible = ref(false)
const saving = ref(false)
const uploadUrl = '/api/v1/admin/uploads'
const uploadHeaders = { Authorization: `Bearer ${localStorage.getItem('feiyi-token') || ''}` }
const form = reactive({
  item_id: null, file_path: '', file_type: 'image', media_role: 'gallery',
  is_ai: 1, ai_platform: 'Seedream 5.5', prompt_id: '', sort_no: 10, remark: ''
})

async function loadItems() {
  const data = await request.get('/admin/heritage-items', { params: { page: 1, pageSize: 50 } })
  itemOptions.value = data.list
}

async function load() {
  loading.value = true
  try {
    const data = await request.get('/admin/media-assets', {
      params: { page: page.value, pageSize: pageSize.value, itemId: filterItem.value, role: filterRole.value }
    })
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

function itemTitle(id) {
  return itemOptions.value.find((i) => i.id === id)?.title || `#${id}`
}

function roleLabel(v) {
  return ROLES.find((r) => r.value === v)?.label || v
}

function openCreate() {
  Object.assign(form, {
    item_id: filterItem.value || itemOptions.value[0]?.id || null,
    file_path: '', file_type: 'image', media_role: 'gallery',
    is_ai: 1, ai_platform: 'Seedream 5.5', prompt_id: '', sort_no: 10, remark: ''
  })
  dialogVisible.value = true
}

async function onUploadSuccess(res) {
  if (res.code !== 0) {
    return ElMessage.error(res.message || '上传失败')
  }
  form.file_path = res.data.file_path
  if (res.data.mime?.startsWith('audio')) form.file_type = 'audio'
  if (res.data.mime?.startsWith('video')) form.file_type = 'video'
  if (res.data.mime?.startsWith('image')) form.file_type = 'image'
  ElMessage.success('文件已上传，已自动填入路径')
}

async function save() {
  if (!form.item_id) return ElMessage.warning('请选择所属项目')
  if (!form.file_path.trim()) return ElMessage.warning('请先上传文件或填写文件路径')
  if (Number(form.is_ai) === 1 && !form.prompt_id.trim()) {
    return ElMessage.warning('AI 素材必须填写提示词台账编号，如 PR-H001-01')
  }
  saving.value = true
  try {
    await request.post('/admin/media-assets', { ...form })
    ElMessage.success('素材已登记')
    dialogVisible.value = false
    load()
  } finally {
    saving.value = false
  }
}

async function remove(row) {
  await ElMessageBox.confirm('删除后前台将不再展示该素材，确定吗？', '提示', { type: 'warning' })
  await request.delete(`/admin/media-assets/${row.id}`)
  ElMessage.success('已删除')
  load()
}

onMounted(async () => {
  await loadItems()
  load()
})
</script>

<template>
  <div>
    <div class="toolbar">
      <el-select v-model="filterItem" placeholder="全部项目" clearable style="width: 220px" @change="load">
        <el-option v-for="it in itemOptions" :key="it.id" :label="`${it.item_code} ${it.title}`" :value="it.id" />
      </el-select>
      <el-select v-model="filterRole" placeholder="全部角色" clearable style="width: 150px" @change="load">
        <el-option v-for="r in ROLES" :key="r.value" :label="r.label" :value="r.value" />
      </el-select>
      <el-button type="primary" :icon="'Plus'" @click="openCreate">登记素材</el-button>
      <span class="hint">先上传拿到路径，再登记入库；AI 素材必须填提示词编号</span>
    </div>

    <el-table v-loading="loading" :data="list" border stripe>
      <el-table-column label="所属项目" width="180">
        <template #default="{ row }">{{ itemTitle(row.item_id) }}</template>
      </el-table-column>
      <el-table-column label="角色" width="110">
        <template #default="{ row }">{{ roleLabel(row.media_role) }}</template>
      </el-table-column>
      <el-table-column prop="file_type" label="类型" width="80" />
      <el-table-column prop="file_path" label="文件路径" min-width="220" show-overflow-tooltip />
      <el-table-column label="AI" width="70">
        <template #default="{ row }">
          <el-tag v-if="row.is_ai === 1" type="warning" size="small">AI</el-tag>
          <span v-else>—</span>
        </template>
      </el-table-column>
      <el-table-column prop="ai_platform" label="生成平台" width="130" />
      <el-table-column prop="prompt_id" label="提示词编号" width="130" />
      <el-table-column label="操作" width="90">
        <template #default="{ row }">
          <el-button text type="danger" size="small" @click="remove(row)">删除</el-button>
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

    <el-dialog v-model="dialogVisible" title="登记素材" width="600px">
      <el-form :model="form" label-width="100px">
        <el-form-item label="所属项目" required>
          <el-select v-model="form.item_id" style="width: 100%">
            <el-option v-for="it in itemOptions" :key="it.id" :label="`${it.item_code} ${it.title}`" :value="it.id" />
          </el-select>
        </el-form-item>

        <el-form-item label="上传文件">
          <el-upload
            :action="uploadUrl"
            name="file"
            :headers="uploadHeaders"
            :show-file-list="false"
            :on-success="onUploadSuccess"
            :on-error="() => ElMessage.error('上传失败，检查后端与文件大小（≤20MB）')"
          >
            <el-button>选择文件上传</el-button>
          </el-upload>
          <span class="tip">支持 jpg/png/webp/mp3/mp4，≤20MB</span>
        </el-form-item>

        <el-form-item label="文件路径" required>
          <el-input v-model="form.file_path" placeholder="H001/封面.jpg" />
        </el-form-item>
        <el-form-item label="文件类型">
          <el-select v-model="form.file_type" style="width: 100%">
            <el-option label="图片 image" value="image" />
            <el-option label="音频 audio" value="audio" />
            <el-option label="视频 video" value="video" />
          </el-select>
        </el-form-item>
        <el-form-item label="素材角色">
          <el-select v-model="form.media_role" style="width: 100%">
            <el-option v-for="r in ROLES" :key="r.value" :label="r.label" :value="r.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="是否 AI 生成">
          <el-switch v-model="form.is_ai" :active-value="1" :inactive-value="0" />
        </el-form-item>
        <el-form-item v-if="form.is_ai === 1" label="生成平台">
          <el-input v-model="form.ai_platform" placeholder="Seedream 5.5 / Seedance 2.0" />
        </el-form-item>
        <el-form-item v-if="form.is_ai === 1" label="提示词编号" required>
          <el-input v-model="form.prompt_id" placeholder="PR-H001-01（来自提示词台账）" />
        </el-form-item>
        <el-form-item label="排序号">
          <el-input-number v-model="form.sort_no" :min="0" :max="9999" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="form.remark" maxlength="200" placeholder="尺寸、时长、用途等" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="save">登记</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.toolbar { display: flex; gap: 10px; align-items: center; margin-bottom: 14px; flex-wrap: wrap; }
.hint { font-size: 12px; color: #9a9188; margin-left: auto; }
.tip { margin-left: 10px; font-size: 12px; color: #9a9188; }
.pager { display: flex; justify-content: flex-end; margin-top: 14px; }
</style>
