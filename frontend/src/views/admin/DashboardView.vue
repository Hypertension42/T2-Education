<template>
  <div class="space-y-6">
    <!-- 欢迎卡片 -->
    <div class="bg-gradient-to-br from-primary to-info rounded-2xl p-6 text-white">
      <div class="flex items-center gap-4">
        <div class="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center">
          <Shield class="w-6 h-6" />
        </div>
        <div>
          <h2 class="text-xl font-bold">欢迎回来，{{ userStore.userInfo?.username || '管理员' }}！</h2>
          <p class="text-white/80 text-sm">这里是管理后台仪表盘，您可以在这里查看系统概览。</p>
        </div>
      </div>
    </div>

    <!-- 统计卡片 -->
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <div
        v-for="stat in statsDisplay"
        :key="stat.label"
        class="bg-bg-card rounded-xl p-6 border border-border"
      >
        <div class="flex items-center gap-4">
          <div
            class="w-12 h-12 rounded-xl flex items-center justify-center"
            :class="stat.bgClass"
          >
            <component :is="stat.icon" class="w-6 h-6" :class="stat.iconClass" />
          </div>
          <div>
            <p class="text-2xl font-bold text-text-primary">
              <span v-if="loading" class="animate-pulse">--</span>
              <span v-else>{{ stat.value }}</span>
            </p>
            <p class="text-sm text-text-secondary">{{ stat.label }}</p>
          </div>
        </div>
      </div>
    </div>

    <!-- 快捷操作 -->
    <div class="bg-bg-card rounded-xl p-6 border border-border">
      <h3 class="text-lg font-semibold text-text-primary mb-4">快捷操作</h3>
      <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
        <router-link
          v-for="action in quickActions"
          :key="action.path"
          :to="action.path"
          class="flex flex-col items-center gap-2 p-4 rounded-lg bg-bg-page hover:bg-primary/5 transition-colors"
        >
          <div
            class="w-10 h-10 rounded-lg flex items-center justify-center"
            :class="action.bgClass"
          >
            <component :is="action.icon" class="w-5 h-5" :class="action.iconClass" />
          </div>
          <span class="text-sm text-text-primary">{{ action.name }}</span>
        </router-link>
      </div>
    </div>

    <!-- 系统状态 -->
    <div class="bg-bg-card rounded-xl p-6 border border-border">
      <h3 class="text-lg font-semibold text-text-primary mb-4">系统状态</h3>
      <div class="space-y-3">
        <div class="flex items-center justify-between py-2 border-b border-border">
          <span class="text-text-secondary">系统版本</span>
          <span class="text-text-primary font-medium">v1.0.0</span>
        </div>
        <div class="flex items-center justify-between py-2 border-b border-border">
          <span class="text-text-secondary">服务状态</span>
          <span class="flex items-center gap-2 text-success">
            <span class="w-2 h-2 bg-success rounded-full animate-pulse"></span>
            正常运行
          </span>
        </div>
        <div class="flex items-center justify-between py-2">
          <span class="text-text-secondary">最后更新时间</span>
          <span class="text-text-primary">{{ new Date().toLocaleString() }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import {
  Shield,
  Users,
  BookOpen,
  FileText,
  ShoppingCart,
  Plus,
  Upload,
  Settings,
  UserPlus,
} from 'lucide-vue-next'
import { useUserStore } from '@/stores/modules/user'
import { getDashboardStats, type DashboardStats } from '@/api/admin'

const userStore = useUserStore()

const loading = ref(true)
const dashboardStats = ref<DashboardStats | null>(null)

// 加载仪表盘数据
const loadDashboardStats = async () => {
  loading.value = true
  try {
    const res = await getDashboardStats()
    dashboardStats.value = res.data
  } catch (error) {
    console.error('加载仪表盘数据失败:', error)
  } finally {
    loading.value = false
  }
}

// 统计数据展示
const statsDisplay = computed(() => [
  {
    label: '总用户数',
    value: dashboardStats.value?.totalUsers ?? '--',
    icon: Users,
    bgClass: 'bg-primary/10',
    iconClass: 'text-primary',
  },
  {
    label: '题库总数',
    value: dashboardStats.value?.totalQuestions ?? '--',
    icon: BookOpen,
    bgClass: 'bg-info/10',
    iconClass: 'text-info',
  },
  {
    label: '今日新增用户',
    value: dashboardStats.value?.todayNewUsers ?? '--',
    icon: UserPlus,
    bgClass: 'bg-success/10',
    iconClass: 'text-success',
  },
  {
    label: '活跃科目',
    value: dashboardStats.value?.activeSubjects ?? '--',
    icon: FileText,
    bgClass: 'bg-warning/10',
    iconClass: 'text-warning',
  },
])

onMounted(() => {
  loadDashboardStats()
})

// 快捷操作
const quickActions = [
  {
    name: '添加用户',
    path: '/admin/users',
    icon: Plus,
    bgClass: 'bg-primary/10',
    iconClass: 'text-primary',
  },
  {
    name: '上传题库',
    path: '/admin/questions',
    icon: Upload,
    bgClass: 'bg-info/10',
    iconClass: 'text-info',
  },
  {
    name: '订单管理',
    path: '/admin/orders',
    icon: ShoppingCart,
    bgClass: 'bg-success/10',
    iconClass: 'text-success',
  },
  {
    name: '系统设置',
    path: '/admin/settings',
    icon: Settings,
    bgClass: 'bg-text-secondary/10',
    iconClass: 'text-text-secondary',
  },
]
</script>
