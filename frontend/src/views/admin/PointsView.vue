<template>
  <div class="space-y-6">
    <!-- 操作按钮 -->
    <div class="bg-bg-card rounded-xl p-4 border border-border">
      <div class="flex flex-wrap items-center gap-4">
        <h2 class="text-lg font-semibold text-text-primary flex-1">积分管理</h2>
        <button
          type="button"
          class="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
          @click="showGiftModal = true"
        >
          <Gift class="w-4 h-4" />
          <span>赠送积分</span>
        </button>
      </div>
    </div>

    <!-- 用户列表 -->
    <div class="bg-bg-card rounded-xl border border-border overflow-hidden">
      <!-- 搜索栏 -->
      <div class="p-4 border-b border-border">
        <div class="relative max-w-md">
          <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-text-secondary" />
          <input
            v-model="searchKeyword"
            type="text"
            placeholder="搜索用户名或邮箱..."
            class="w-full pl-10 pr-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary placeholder-text-secondary focus:outline-none focus:border-primary"
            @input="debouncedSearch"
          />
        </div>
      </div>

      <!-- 用户表格 -->
      <div class="overflow-x-auto">
        <table class="w-full">
          <thead class="bg-bg-page">
            <tr>
              <th class="px-4 py-3 text-left text-sm font-medium text-text-secondary">用户名</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-text-secondary">邮箱</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-text-secondary">角色</th>
              <th class="px-4 py-3 text-left text-sm font-medium text-text-secondary">状态</th>
              <th class="px-4 py-3 text-right text-sm font-medium text-text-secondary">操作</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            <tr v-if="loading" class="text-center">
              <td colspan="5" class="px-4 py-8 text-text-secondary">
                <Loader2 class="w-6 h-6 mx-auto animate-spin" />
                <p class="mt-2">加载中...</p>
              </td>
            </tr>
            <tr v-else-if="users.length === 0" class="text-center">
              <td colspan="5" class="px-4 py-8 text-text-secondary">
                <Users class="w-12 h-12 mx-auto mb-2 opacity-20" />
                <p>暂无用户数据</p>
              </td>
            </tr>
            <tr v-for="user in users" :key="user.id" class="hover:bg-bg-page/50">
              <td class="px-4 py-3">
                <span class="font-medium text-text-primary">{{ user.username }}</span>
              </td>
              <td class="px-4 py-3 text-text-secondary">{{ user.email }}</td>
              <td class="px-4 py-3">
                <span
                  :class="[
                    'px-2 py-1 text-xs rounded-full',
                    user.role === 'admin'
                      ? 'bg-primary/10 text-primary'
                      : 'bg-info/10 text-info',
                  ]"
                >
                  {{ user.role === 'admin' ? '管理员' : '学生' }}
                </span>
              </td>
              <td class="px-4 py-3">
                <span
                  :class="[
                    'px-2 py-1 text-xs rounded-full',
                    user.status === 'active'
                      ? 'bg-success/10 text-success'
                      : 'bg-error/10 text-error',
                  ]"
                >
                  {{ user.status === 'active' ? '正常' : '禁用' }}
                </span>
              </td>
              <td class="px-4 py-3 text-right">
                <button
                  type="button"
                  class="px-3 py-1.5 text-sm bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition-colors"
                  @click="openGiftModalForUser(user)"
                >
                  <Gift class="w-4 h-4 inline-block mr-1" />
                  赠送积分
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- 分页 -->
      <div v-if="totalPages > 1" class="px-4 py-3 border-t border-border flex items-center justify-between">
        <p class="text-sm text-text-secondary">
          共 {{ total }} 条记录，第 {{ currentPage }} / {{ totalPages }} 页
        </p>
        <div class="flex gap-2">
          <button
            type="button"
            :disabled="currentPage <= 1"
            class="px-3 py-1.5 text-sm border border-border rounded-lg hover:bg-bg-page disabled:opacity-50 disabled:cursor-not-allowed"
            @click="changePage(currentPage - 1)"
          >
            上一页
          </button>
          <button
            type="button"
            :disabled="currentPage >= totalPages"
            class="px-3 py-1.5 text-sm border border-border rounded-lg hover:bg-bg-page disabled:opacity-50 disabled:cursor-not-allowed"
            @click="changePage(currentPage + 1)"
          >
            下一页
          </button>
        </div>
      </div>
    </div>

    <!-- 赠送积分弹窗 -->
    <Teleport to="body">
      <div
        v-if="showGiftModal"
        class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
        @click.self="closeGiftModal"
      >
        <div class="bg-bg-card rounded-xl p-6 w-full max-w-md mx-4 shadow-xl">
          <div class="flex items-center justify-between mb-6">
            <h3 class="text-lg font-semibold text-text-primary">赠送积分</h3>
            <button
              type="button"
              class="p-1 text-text-secondary hover:text-text-primary"
              @click="closeGiftModal"
            >
              <X class="w-5 h-5" />
            </button>
          </div>

          <form @submit.prevent="handleGiftPoints">
            <!-- 用户选择 -->
            <div class="mb-4">
              <label class="block text-sm font-medium text-text-secondary mb-2">目标用户</label>
              <div v-if="selectedUser" class="p-3 bg-bg-page rounded-lg border border-border">
                <p class="font-medium text-text-primary">{{ selectedUser.username }}</p>
                <p class="text-sm text-text-secondary">{{ selectedUser.email }}</p>
              </div>
              <div v-else class="relative">
                <input
                  v-model="giftForm.userId"
                  type="text"
                  placeholder="请输入用户ID"
                  required
                  class="w-full px-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary placeholder-text-secondary focus:outline-none focus:border-primary"
                />
              </div>
            </div>

            <!-- 积分数量 -->
            <div class="mb-4">
              <label class="block text-sm font-medium text-text-secondary mb-2">赠送积分数量</label>
              <input
                v-model.number="giftForm.amount"
                type="number"
                min="1"
                max="100000"
                required
                placeholder="请输入积分数量"
                class="w-full px-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary placeholder-text-secondary focus:outline-none focus:border-primary"
              />
            </div>

            <!-- 备注 -->
            <div class="mb-6">
              <label class="block text-sm font-medium text-text-secondary mb-2">备注（可选）</label>
              <input
                v-model="giftForm.reason"
                type="text"
                placeholder="如：测试账号充值"
                class="w-full px-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary placeholder-text-secondary focus:outline-none focus:border-primary"
              />
            </div>

            <!-- 快捷选择 -->
            <div class="mb-6">
              <label class="block text-sm font-medium text-text-secondary mb-2">快捷选择</label>
              <div class="flex flex-wrap gap-2">
                <button
                  v-for="amount in quickAmounts"
                  :key="amount"
                  type="button"
                  :class="[
                    'px-3 py-1.5 text-sm rounded-lg border transition-colors',
                    giftForm.amount === amount
                      ? 'border-primary bg-primary/10 text-primary'
                      : 'border-border text-text-secondary hover:border-primary',
                  ]"
                  @click="giftForm.amount = amount"
                >
                  {{ amount }}
                </button>
              </div>
            </div>

            <!-- 按钮 -->
            <div class="flex gap-3">
              <button
                type="button"
                class="flex-1 px-4 py-2 border border-border text-text-primary rounded-lg hover:bg-bg-page transition-colors"
                @click="closeGiftModal"
              >
                取消
              </button>
              <button
                type="submit"
                :disabled="submitting"
                class="flex-1 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
              >
                <Loader2 v-if="submitting" class="w-4 h-4 animate-spin inline-block mr-2" />
                {{ submitting ? '处理中...' : '确认赠送' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Search, Gift, Users, X, Loader2 } from 'lucide-vue-next'
import { getUsers, giftPoints, type GiftPointsDto } from '@/api/admin'
import type { User } from '@/types/api'

// 用户列表
const users = ref<User[]>([])
const loading = ref(false)
const searchKeyword = ref('')
const currentPage = ref(1)
const total = ref(0)
const totalPages = ref(0)
const limit = 10

// 赠送积分弹窗
const showGiftModal = ref(false)
const submitting = ref(false)
const selectedUser = ref<User | null>(null)
const giftForm = ref<GiftPointsDto>({
  userId: '',
  amount: 1000,
  reason: '',
})

// 快捷金额选项
const quickAmounts = [100, 500, 1000, 2000, 5000, 10000]

// 加载用户列表
const loadUsers = async () => {
  loading.value = true
  try {
    const res = await getUsers({
      page: currentPage.value,
      limit,
      search: searchKeyword.value || undefined,
    })
    users.value = res.data
    total.value = res.total
    totalPages.value = res.totalPages
  } catch (error) {
    console.error('加载用户列表失败:', error)
  } finally {
    loading.value = false
  }
}

// 防抖搜索
let searchTimer: ReturnType<typeof setTimeout>
const debouncedSearch = () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    currentPage.value = 1
    loadUsers()
  }, 300)
}

// 切换页码
const changePage = (page: number) => {
  currentPage.value = page
  loadUsers()
}

// 打开赠送弹窗（指定用户）
const openGiftModalForUser = (user: User) => {
  selectedUser.value = user
  giftForm.value = {
    userId: user.id,
    amount: 1000,
    reason: '',
  }
  showGiftModal.value = true
}

// 关闭弹窗
const closeGiftModal = () => {
  showGiftModal.value = false
  selectedUser.value = null
  giftForm.value = {
    userId: '',
    amount: 1000,
    reason: '',
  }
}

// 赠送积分
const handleGiftPoints = async () => {
  if (!giftForm.value.userId || !giftForm.value.amount) return

  submitting.value = true
  try {
    const res = await giftPoints(giftForm.value)
    alert(res.message)
    closeGiftModal()
  } catch (error: unknown) {
    const err = error as { response?: { data?: { message?: string } } }
    alert(err.response?.data?.message || '赠送失败')
  } finally {
    submitting.value = false
  }
}

onMounted(() => {
  loadUsers()
})
</script>
