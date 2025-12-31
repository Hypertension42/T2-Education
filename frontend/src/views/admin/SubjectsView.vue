<template>
  <div class="space-y-6">
    <!-- 统计卡片 -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
      <div class="bg-bg-card rounded-xl p-4 border border-border">
        <p class="text-2xl font-bold text-text-primary">{{ stats.total }}</p>
        <p class="text-sm text-text-secondary">总科目</p>
      </div>
      <div class="bg-bg-card rounded-xl p-4 border border-border">
        <p class="text-2xl font-bold text-success">{{ stats.active }}</p>
        <p class="text-sm text-text-secondary">已启用</p>
      </div>
      <div class="bg-bg-card rounded-xl p-4 border border-border">
        <p class="text-2xl font-bold text-warning">{{ stats.inactive }}</p>
        <p class="text-sm text-text-secondary">已禁用</p>
      </div>
      <div class="bg-bg-card rounded-xl p-4 border border-border">
        <p class="text-2xl font-bold text-info">{{ stats.totalQuestions }}</p>
        <p class="text-sm text-text-secondary">总题目数</p>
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
              placeholder="搜索科目名称..."
              class="w-full pl-10 pr-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary placeholder-text-secondary focus:outline-none focus:border-primary"
              @input="debouncedSearch"
            />
          </div>
        </div>

        <!-- 状态筛选 -->
        <select
          v-model="activeFilter"
          class="px-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary focus:outline-none focus:border-primary"
          @change="loadSubjects"
        >
          <option value="">全部状态</option>
          <option value="true">已启用</option>
          <option value="false">已禁用</option>
        </select>

        <!-- 添加科目按钮 -->
        <button
          type="button"
          class="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
          @click="openCreateModal"
        >
          <Plus class="w-4 h-4" />
          <span>添加科目</span>
        </button>
      </div>
    </div>

    <!-- 科目列表 -->
    <div class="bg-bg-card rounded-xl border border-border overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full">
          <thead class="bg-bg-page">
            <tr>
              <th class="px-4 py-3 text-left text-sm font-medium text-text-secondary">科目名称</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-text-secondary">描述</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-text-secondary">题目数量</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-text-secondary">状态</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-text-secondary">创建时间</th>
              <th class="px-4 py-3 text-right text-sm font-medium text-text-secondary">操作</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            <tr v-if="loading" class="text-center">
              <td colspan="6" class="px-4 py-8 text-text-secondary">
                <Loader2 class="w-6 h-6 animate-spin mx-auto" />
              </td>
            </tr>
            <tr v-else-if="subjects.length === 0" class="text-center">
              <td colspan="6" class="px-4 py-8 text-text-secondary">暂无数据</td>
            </tr>
            <tr v-for="subject in subjects" :key="subject.id" class="hover:bg-bg-page/50">
              <td class="px-4 py-3">
                <div 
                  class="flex items-center gap-3 cursor-pointer group"
                  @click="router.push(`/admin/subjects/${subject.id}`)"
                >
                  <div class="w-8 h-8 bg-info/10 rounded-full flex items-center justify-center group-hover:bg-info/20 transition-colors">
                    <BookOpen class="w-4 h-4 text-info" />
                  </div>
                  <span class="text-sm font-medium text-text-primary group-hover:text-primary transition-colors">{{ subject.name }}</span>
                  <ChevronRight class="w-4 h-4 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              </td>
              <td class="px-4 py-3 text-sm text-text-secondary max-w-xs truncate">
                {{ subject.description || '-' }}
              </td>
              <td class="px-4 py-3">
                <button
                  class="text-sm text-primary hover:underline"
                  @click="router.push(`/admin/subjects/${subject.id}`)"
                >
                  {{ subject.questionCount }} 题
                </button>
              </td>
              <td class="px-4 py-3">
                <span
                  class="px-2 py-1 text-xs font-medium rounded-full"
                  :class="subject.isActive ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'"
                >
                  {{ subject.isActive ? '已启用' : '已禁用' }}
                </span>
              </td>
              <td class="px-4 py-3 text-sm text-text-secondary">
                {{ formatDate(subject.createdAt) }}
              </td>
              <td class="px-4 py-3 text-right">
                <div class="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    class="p-2 text-text-secondary hover:text-primary hover:bg-primary/5 rounded-lg transition-colors"
                    title="编辑"
                    @click="openEditModal(subject)"
                  >
                    <Pencil class="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    class="p-2 text-text-secondary hover:text-error hover:bg-error/5 rounded-lg transition-colors"
                    title="删除"
                    @click="confirmDelete(subject)"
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

    <!-- 创建/编辑科目弹窗 -->
    <div
      v-if="showModal"
      class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      @click.self="closeModal"
    >
      <div class="bg-bg-card rounded-xl p-6 w-full max-w-md mx-4 shadow-xl">
        <h3 class="text-lg font-semibold text-text-primary mb-4">
          {{ editingSubject ? '编辑科目' : '添加科目' }}
        </h3>
        <form @submit.prevent="handleSubmit">
          <div class="space-y-4">
            <div>
              <label class="block text-sm font-medium text-text-secondary mb-1">科目名称</label>
              <input
                v-model="formData.name"
                type="text"
                required
                class="w-full px-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label class="block text-sm font-medium text-text-secondary mb-1">描述</label>
              <textarea
                v-model="formData.description"
                rows="3"
                class="w-full px-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary focus:outline-none focus:border-primary resize-none"
              ></textarea>
            </div>
            <div class="flex items-center gap-2">
              <input
                id="isActive"
                v-model="formData.isActive"
                type="checkbox"
                class="w-4 h-4 rounded border-border text-primary focus:ring-primary"
              />
              <label for="isActive" class="text-sm text-text-primary">启用科目</label>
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
          确定要删除科目 <span class="font-medium text-text-primary">{{ deletingSubject?.name }}</span> 吗？
          <span v-if="deletingSubject?.questionCount" class="text-error">
            该科目下有 {{ deletingSubject.questionCount }} 道题目，需先删除题目。
          </span>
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
import { useRouter } from 'vue-router'
import { Search, Plus, BookOpen, Pencil, Trash2, Loader2, ChevronRight } from 'lucide-vue-next'
import {
  getSubjects,
  getSubjectStats,
  createSubject,
  updateSubject,
  deleteSubject,
  type SubjectStats,
  type CreateSubjectDto,
  type UpdateSubjectDto,
} from '@/api/admin'
import type { Subject } from '@/types/api'

const router = useRouter()

// 状态
const loading = ref(false)
const submitting = ref(false)
const subjects = ref<Subject[]>([])
const stats = ref<SubjectStats>({
  total: 0,
  active: 0,
  inactive: 0,
  totalQuestions: 0,
})

// 分页
const currentPage = ref(1)
const total = ref(0)
const totalPages = ref(0)
const limit = 20

// 筛选
const searchQuery = ref('')
const activeFilter = ref<'' | 'true' | 'false'>('')

// 弹窗状态
const showModal = ref(false)
const showDeleteModal = ref(false)
const editingSubject = ref<Subject | null>(null)
const deletingSubject = ref<Subject | null>(null)

// 表单数据
const formData = reactive({
  name: '',
  description: '',
  isActive: true,
})

// 防抖搜索
let searchTimeout: ReturnType<typeof setTimeout>
const debouncedSearch = () => {
  clearTimeout(searchTimeout)
  searchTimeout = setTimeout(() => {
    currentPage.value = 1
    loadSubjects()
  }, 300)
}

// 加载科目列表
const loadSubjects = async () => {
  loading.value = true
  try {
    const res = await getSubjects({
      page: currentPage.value,
      limit,
      search: searchQuery.value || undefined,
      isActive: activeFilter.value ? activeFilter.value === 'true' : undefined,
    })
    subjects.value = res.data
    total.value = res.total
    totalPages.value = res.totalPages
  } catch (error) {
    console.error('Failed to load subjects:', error)
  } finally {
    loading.value = false
  }
}

// 加载统计
const loadStats = async () => {
  try {
    stats.value = await getSubjectStats()
  } catch (error) {
    console.error('Failed to load stats:', error)
  }
}

// 分页
const goToPage = (page: number) => {
  currentPage.value = page
  loadSubjects()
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

// 打开创建弹窗
const openCreateModal = () => {
  editingSubject.value = null
  Object.assign(formData, {
    name: '',
    description: '',
    isActive: true,
  })
  showModal.value = true
}

// 打开编辑弹窗
const openEditModal = (subject: Subject) => {
  editingSubject.value = subject
  Object.assign(formData, {
    name: subject.name,
    description: subject.description || '',
    isActive: subject.isActive,
  })
  showModal.value = true
}

// 关闭弹窗
const closeModal = () => {
  showModal.value = false
  editingSubject.value = null
}

// 提交表单
const handleSubmit = async () => {
  submitting.value = true
  try {
    if (editingSubject.value) {
      const updateData: UpdateSubjectDto = {
        name: formData.name,
        description: formData.description || undefined,
        isActive: formData.isActive,
      }
      await updateSubject(editingSubject.value.id, updateData)
    } else {
      const createData: CreateSubjectDto = {
        name: formData.name,
        description: formData.description || undefined,
        isActive: formData.isActive,
      }
      await createSubject(createData)
    }
    closeModal()
    loadSubjects()
    loadStats()
  } catch (error) {
    console.error('Failed to save subject:', error)
    alert('保存失败，请重试')
  } finally {
    submitting.value = false
  }
}

// 确认删除
const confirmDelete = (subject: Subject) => {
  deletingSubject.value = subject
  showDeleteModal.value = true
}

// 执行删除
const handleDelete = async () => {
  if (!deletingSubject.value) return
  submitting.value = true
  try {
    await deleteSubject(deletingSubject.value.id)
    showDeleteModal.value = false
    deletingSubject.value = null
    loadSubjects()
    loadStats()
  } catch (error) {
    console.error('Failed to delete subject:', error)
    alert('删除失败，请重试')
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  loadSubjects()
  loadStats()
})
</script>
