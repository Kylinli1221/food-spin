<template>
  <div class="users-page">
    <el-card shadow="never">
      <div class="toolbar">
        <el-input
          v-model="keyword"
          class="search-input"
          placeholder="按设备 ID 筛选（仅筛选当前页）"
          clearable
        >
          <template #prefix>
            <el-icon><Search /></el-icon>
          </template>
        </el-input>
      </div>

      <el-table :data="filteredList" v-loading="loading" stripe>
        <el-table-column prop="id" label="ID" width="90" />
        <el-table-column label="设备 ID" min-width="220">
          <template #default="{ row }">
            <el-tooltip :content="row.device_id" placement="top" :disabled="!row.device_id">
              <span class="device-id">{{ row.device_id }}</span>
            </el-tooltip>
          </template>
        </el-table-column>
        <el-table-column prop="provider" label="注册方式" width="100" />
        <el-table-column label="注册时间" width="170">
          <template #default="{ row }">{{ formatTime(row.created_at) }}</template>
        </el-table-column>
        <el-table-column label="最近活跃" width="170">
          <template #default="{ row }">{{ formatTime(row.last_active_at) }}</template>
        </el-table-column>
        <el-table-column prop="event_count" label="事件数" width="90" align="right" />
        <el-table-column prop="spin_count" label="转盘次数" width="90" align="right" />
      </el-table>

      <div class="pagination">
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :total="total"
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next, jumper"
          @current-change="loadUsers"
          @size-change="onSizeChange"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import client from '../api/client'

interface AdminUser {
  id: number
  device_id: string
  provider: string
  created_at: string
  last_active_at: string
  event_count: number
  spin_count: number
}

interface UsersResponse {
  list: AdminUser[]
  total: number
  page: number
  pageSize: number
}

const loading = ref(false)
const list = ref<AdminUser[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const keyword = ref('')

const filteredList = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  if (!kw) return list.value
  return list.value.filter((u) => (u.device_id || '').toLowerCase().includes(kw))
})

function formatTime(value: string): string {
  if (!value) return '-'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

async function loadUsers() {
  loading.value = true
  try {
    const { data } = await client.get<UsersResponse>('/admin/users', {
      params: { page: page.value, pageSize: pageSize.value }
    })
    list.value = data.list
    total.value = data.total
  } catch (e: any) {
    ElMessage.error('加载用户列表失败')
  } finally {
    loading.value = false
  }
}

function onSizeChange() {
  page.value = 1
  loadUsers()
}

onMounted(loadUsers)
</script>

<style scoped>
.toolbar {
  margin-bottom: 16px;
}
.search-input {
  width: 300px;
}
.device-id {
  display: inline-block;
  max-width: 220px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: middle;
}
.pagination {
  margin-top: 16px;
  display: flex;
  justify-content: flex-end;
}
</style>
