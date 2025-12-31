<template>
  <div class="space-y-6">
    <!-- 统计卡片 -->
    <div class="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
      <div class="bg-bg-card rounded-xl p-4 border border-border">
        <p class="text-2xl font-bold text-text-primary">{{ stats.total }}</p>
        <p class="text-sm text-text-secondary">总用户</p>
      </div>
      <div class="bg-bg-card rounded-xl p-4 border border-border">
        <p class="text-2xl font-bold text-success">{{ stats.active }}</p>
        <p class="text-sm text-text-secondary">活跃</p>
      </div>
      <div class="bg-bg-card rounded-xl p-4 border border-border">
        <p class="text-2xl font-bold text-warning">{{ stats.inactive }}</p>
        <p class="text-sm text-text-secondary">未激活</p>
      </div>
      <div class="bg-bg-card rounded-xl p-4 border border-border">
        <p class="text-2xl font-bold text-error">{{ stats.banned }}</p>
        <p class="text-sm text-text-secondary">已封禁</p>
      </div>
      <div class="bg-bg-card rounded-xl p-4 border border-border">
        <p class="text-2xl font-bold text-primary">{{ stats.admins }}</p>
        <p class="text-sm text-text-secondary">管理员</p>
      </div>
      <div class="bg-bg-card rounded-xl p-4 border border-border">
        <p class="text-2xl font-bold text-info">{{ stats.students }}</p>
        <p class="text-sm text-text-secondary">学生</p>
      </div>
    </div>

    <!-- 工具栏 -->
    <div class="bg-bg-card rounded-xl p-4 border border-border">
      <div class="flex flex-wrap items-center gap-4">
        <!-- 搜索 -->
        <div class="flex-1 min-w-[200px]">
          <div class="relative">
            <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
            <input
              v-model="searchQuery"
              type="text"
              placeholder="搜索用户名、邮箱..."
              class="w-full pl-10 pr-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary placeholder-text-secondary focus:outline-none focus:border-primary"
              @input="debouncedSearch"
            />
          </div>
        </div>

        <!-- 角色筛选 -->
        <select
          v-model="roleFilter"
          class="px-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary focus:outline-none focus:border-primary"
          @change="loadUsers"
        >
          <option value="">全部角色</option>
          <option value="admin">管理员</option>
          <option value="student">学生</option>
        </select>

        <!-- 状态筛选 -->
        <select
          v-model="statusFilter"
          class="px-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary focus:outline-none focus:border-primary"
          @change="loadUsers"
        >
          <option value="">全部状态</option>
          <option value="active">活跃</option>
          <option value="inactive">未激活</option>
          <option value="banned">已封禁</option>
        </select>

        <!-- 添加用户按钮 -->
        <button
          type="button"
          class="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
          @click="openCreateModal"
        >
          <Plus class="w-4 h-4" />
          <span>添加用户</span>
        </button>
      </div>
    </div>

    <!-- 用户列表 -->
    <div class="bg-bg-card rounded-xl border border-border overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full">
          <thead class="bg-bg-page">
            <tr>
              <th class="px-4 py-3 text-left text-sm font-medium text-text-secondary">用户名</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-text-secondary">邮箱</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-text-secondary">角色</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-text-secondary">状态</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-text-secondary">最后登录</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-text-secondary">创建时间</th>
              <th class="px-4 py-3 text-right text-sm font-medium text-text-secondary">操作</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            <tr v-if="loading" class="text-center">
              <td colspan="7" class="px-4 py-8 text-text-secondary">
                <Loader2 class="w-6 h-6 animate-spin mx-auto" />
              </td>
            </tr>
            <tr v-else-if="users.length === 0" class="text-center">
              <td colspan="7" class="px-4 py-8 text-text-secondary">暂无数据</td>
            </tr>
            <tr v-for="user in users" :key="user.id" class="hover:bg-bg-page/50">
              <td class="px-4 py-3">
                <div class="flex items-center gap-3">
                  <div class="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                    <User class="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <p class="text-sm font-medium text-text-primary">{{ user.username }}</p>
                    <p v-if="user.fullName" class="text-xs text-text-secondary">{{ user.fullName }}</p>
                  </div>
                </div>
              </td>
              <td class="px-4 py-3 text-sm text-text-primary">{{ user.email }}</td>
              <td class="px-4 py-3">
                <span
                  class="px-2 py-1 text-xs font-medium rounded-full"
                  :class="user.role === 'admin' ? 'bg-primary/10 text-primary' : 'bg-info/10 text-info'"
                >
                  {{ user.role === 'admin' ? '管理员' : '学生' }}
                </span>
              </td>
              <td class="px-4 py-3">
                <span
                  class="px-2 py-1 text-xs font-medium rounded-full"
                  :class="getStatusClass(user.status)"
                >
                  {{ getStatusText(user.status) }}
                </span>
              </td>
              <td class="px-4 py-3 text-sm text-text-secondary">
                {{ user.lastLoginAt ? formatDate(user.lastLoginAt) : '-' }}
              </td>
              <td class="px-4 py-3 text-sm text-text-secondary">
                {{ formatDate(user.createdAt) }}
              </td>
              <td class="px-4 py-3 text-right">
                <div class="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    class="p-2 text-text-secondary hover:text-primary hover:bg-primary/5 rounded-lg transition-colors"
                    title="编辑"
                    @click="openEditModal(user)"
                  >
                    <Pencil class="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    class="p-2 text-text-secondary hover:text-error hover:bg-error/5 rounded-lg transition-colors"
                    title="删除"
                    @click="confirmDelete(user)"
                  >
                    <Trash2 class="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 分页 -->
      <div v-if="totalPages > 1" class="flex items-center justify-between px-4 py-3 border-t border-border">
        <p class="text-sm text-text-secondary">
          共 {{ total }} 条记录，第 {{ currentPage }} / {{ totalPages }} 页
        </p>
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="px-3 py-1 text-sm border border-border rounded-lg hover:bg-bg-page disabled:opacity-50 disabled:cursor-not-allowed"
            :disabled="currentPage <= 1"
            @click="goToPage(currentPage - 1)"
          >
            上一页
          </button>
          <button
            type="button"
            class="px-3 py-1 text-sm border border-border rounded-lg hover:bg-bg-page disabled:opacity-50 disabled:cursor-not-allowed"
            :disabled="currentPage >= totalPages"
            @click="goToPage(currentPage + 1)"
          >
            下一页
          </button>
        </div>
      </div>
    </div>

    <!-- 创建/编辑用户弹窗 -->
    <div
      v-if="showModal"
      class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      @click.self="closeModal"
    >
      <div class="bg-bg-card rounded-xl p-6 w-full max-w-md mx-4 shadow-xl">
        <h3 class="text-lg font-semibold text-text-primary mb-4">
          {{ editingUser ? '编辑用户' : '添加用户' }}
        </h3>
        <form @submit.prevent="handleSubmit">
          <div class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-text-secondary mb-1">用户名</label>
              <input
                v-model="formData.username"
                type="text"
                required
                class="w-full px-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-text-secondary mb-1">邮箱</label>
              <input
                v-model="formData.email"
                type="email"
                required
                class="w-full px-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-text-secondary mb-1">
                密码 {{ editingUser ? '(留空不修改)' : '' }}
              </label>
              <input
                v-model="formData.password"
                type="password"
                :required="!editingUser"
                class="w-full px-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-text-secondary mb-1">姓名</label>
              <input
                v-model="formData.fullName"
                type="text"
                class="w-full px-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-text-secondary mb-1">角色</label>
              <select
                v-model="formData.role"
                class="w-full px-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary focus:outline-none focus:border-primary"
              >
                <option value="student">学生</option>
                <option value="admin">管理员</option>
              </select>
            </div>
            <div v-if="editingUser">
              <label class="block text-sm font-medium text-text-secondary mb-1">状态</label>
              <select
                v-model="formData.status"
                class="w-full px-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary focus:outline-none focus:border-primary"
              >
                <option value="active">活跃</option>
                <option value="inactive">未激活</option>
                <option value="banned">封禁</option>
              </select>
            </div>
          </div>
          <div class="flex items-center justify-end gap-3 mt-6">
            <button
              type="button"
              class="px-4 py-2 text-text-secondary hover:text-text-primary transition-colors"
              @click="closeModal"
            >
              取消
            </button>
            <button
              type="submit"
              class="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
              :disabled="submitting"
            >
              {{ submitting ? '提交中...' : '确定' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- 删除确认弹窗 -->
    <div
      v-if="showDeleteModal"
      class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      @click.self="showDeleteModal = false"
    >
      <div class="bg-bg-card rounded-xl p-6 w-full max-w-sm mx-4 shadow-xl">
        <h3 class="text-lg font-semibold text-text-primary mb-2">确认删除</h3>
        <p class="text-text-secondary mb-6">
          确定要删除用户 <span class="font-medium text-text-primary">{{ deletingUser?.username }}</span> 吗？此操作不可撤销。
        </p>
        <div class="flex items-center justify-end gap-3">
          <button
            type="button"
            class="px-4 py-2 text-text-secondary hover:text-text-primary transition-colors"
            @click="showDeleteModal = false"
          >
            取消
          </button>
          <button
            type="button"
            class="px-4 py-2 bg-error text-white rounded-lg hover:bg-error/90 transition-colors disabled:opacity-50"
            :disabled="submitting"
            @click="handleDelete"
          >
            {{ submitting ? '删除中...' : '确认删除' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import { Search, Plus, User, Pencil, Trash2, Loader2 } from 'lucide-vue-next'
import {
  getUsers,
  getUserStats,
  createUser,
  updateUser,
  deleteUser,
  type UserStats,
  type CreateUserDto,
  type UpdateUserDto,
} from '@/api/admin'
import type { User as UserType, UserRole, UserStatus } from '@/types/api'

// 状态
const loading = ref(false)
const submitting = ref(false)
const users = ref<UserType[]>([])
const stats = ref<UserStats>({
  total: 0,
  active: 0,
  inactive: 0,
  banned: 0,
  admins: 0,
  students: 0,
})

// 分页
const currentPage = ref(1)
const total = ref(0)
const totalPages = ref(0)
const limit = 20

// 筛选
const searchQuery = ref('')
const roleFilter = ref<UserRole | ''>('')
const statusFilter = ref<UserStatus | ''>('')

// 弹窗状态
const showModal = ref(false)
const showDeleteModal = ref(false)
const editingUser = ref<UserType | null>(null)
const deletingUser = ref<UserType | null>(null)

// 表单数据
const formData = reactive<{
  username: string
  email: string
  password: string
  fullName: string
  role: UserRole
  status: UserStatus
}>({
  username: '',
  email: '',
  password: '',
  fullName: '',
  role: 'student',
  status: 'active',
})

// 防抖搜索
let searchTimeout: ReturnType<typeof setTimeout>
const debouncedSearch = () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    currentPage.value = 1
    loadUsers()
  }, 300)
}

// 加载用户列表
const loadUsers = async () => {
  loading.value = true
  try {
    const res = await getUsers({
      page: currentPage.value,
      limit,
      search: searchQuery.value || undefined,
      role: roleFilter.value || undefined,
      status: statusFilter.value || undefined,
    })
    users.value = res.data
    total.value = res.total
    totalPages.value = res.totalPages
  } catch (error) {
    console.error('Failed to load users:', error)
  } finally {
    loading.value = false
  }
}

// 加载统计
const loadStats = async () => {
  try {
    stats.value = await getUserStats()
  } catch (error) {
    console.error('Failed to load stats:', error)
  }
}

// 分页
const goToPage = (page: number) => {
  currentPage.value = page
  loadUsers()
}

// 格式化日期
const formatDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// 状态样式
const getStatusClass = (status: UserStatus) => {
  switch (status) {
    case 'active':
      return 'bg-success/10 text-success'
    case 'inactive':
      return 'bg-warning/10 text-warning'
    case 'banned':
      return 'bg-error/10 text-error'
    default:
      return 'bg-text-secondary/10 text-text-secondary'
  }
}

const getStatusText = (status: UserStatus) => {
  switch (status) {
    case 'active':
      return '活跃'
    case 'inactive':
      return '未激活'
    case 'banned':
      return '已封禁'
    default:
      return status
  }
}

// 打开创建弹窗
const openCreateModal = () => {
  editingUser.value = null
  Object.assign(formData, {
    username: '',
    email: '',
    password: '',
    fullName: '',
    role: 'student',
    status: 'active',
  })
  showModal.value = true
}

// 打开编辑弹窗
const openEditModal = (user: UserType) => {
  editingUser.value = user
  Object.assign(formData, {
    username: user.username,
    email: user.email,
    password: '',
    fullName: user.fullName || '',
    role: user.role,
    status: user.status,
  })
  showModal.value = true
}

// 关闭弹窗
const closeModal = () => {
  showModal.value = false
  editingUser.value = null
}

// 提交表单
const handleSubmit = async () => {
  submitting.value = true
  try {
    if (editingUser.value) {
      // 更新
      const updateData: UpdateUserDto = {
        username: formData.username,
        email: formData.email,
        role: formData.role,
        status: formData.status,
        fullName: formData.fullName || undefined,
      }
      if (formData.password) {
        updateData.password = formData.password
      }
      await updateUser(editingUser.value.id, updateData)
    } else {
      // 创建
      const createData: CreateUserDto = {
        username: formData.username,
        email: formData.email,
        password: formData.password,
        role: formData.role,
        fullName: formData.fullName || undefined,
      }
      await createUser(createData)
    }
    closeModal()
    loadUsers()
    loadStats()
  } catch (error) {
    console.error('Failed to save user:', error)
    alert('保存失败，请重试')
  } finally {
    submitting.value = false
  }
}

// 确认删除
const confirmDelete = (user: UserType) => {
  deletingUser.value = user
  showDeleteModal.value = true
}

// 执行删除
const handleDelete = async () => {
  if (!deletingUser.value) return
  submitting.value = true
  try {
    await deleteUser(deletingUser.value.id)
    showDeleteModal.value = false
    deletingUser.value = null
    loadUsers()
    loadStats()
  } catch (error) {
    console.error('Failed to delete user:', error)
    alert('删除失败，请重试')
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  loadUsers()
  loadStats()
})
</script>
