<template>
  <div class="min-h-screen bg-bg-page">
    <!-- 顶部导航 -->
    <header class="bg-bg-card border-b border-border">
      <div class="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <GraduationCap class="w-8 h-8 text-primary" />
          <h1 class="text-xl font-semibold text-text-primary">
            {{ appTitle }}
          </h1>
        </div>
        
        <!-- 用户信息 -->
        <div class="flex items-center gap-4">
          <!-- 管理员入口 -->
          <button
            v-if="userStore.isAdmin"
            type="button"
            class="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-warning to-error text-white rounded-lg hover:shadow-lg transition-all"
            @click="goToAdmin"
          >
            <Shield class="w-4 h-4" />
            <span class="hidden sm:inline">管理后台</span>
          </button>
          <!-- 积分显示按钮 -->
          <button
            v-if="userStore.userInfo"
            type="button"
            class="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-primary to-info text-white rounded-lg hover:shadow-lg transition-all"
            @click="goToPoints"
          >
            <Coins class="w-4 h-4" />
            <span class="font-semibold">{{ balance }}</span>
            <span class="text-xs opacity-80">积分</span>
          </button>

          <div v-if="userStore.userInfo" class="flex items-center gap-3">
            <button
              type="button"
              class="w-9 h-9 bg-primary/10 rounded-full flex items-center justify-center hover:bg-primary/20 transition-colors"
              title="个人设置"
              @click="goToSettings"
            >
              <User class="w-5 h-5 text-primary" />
            </button>
            <div class="hidden sm:block">
              <p class="text-sm font-medium text-text-primary">{{ userStore.userInfo.username }}</p>
              <p class="text-xs text-text-secondary">{{ userStore.userInfo.email }}</p>
            </div>
          </div>

          <!-- 设置按钮 -->
          <button
            type="button"
            class="p-2 text-text-secondary hover:text-primary hover:bg-primary/5 rounded-lg transition-colors"
            title="个人设置"
            @click="goToSettings"
          >
            <Settings class="w-5 h-5" />
          </button>

          <button
            type="button"
            class="flex items-center gap-2 px-3 py-2 text-text-secondary hover:text-error hover:bg-error/5 rounded-lg transition-colors"
            @click="handleLogout"
          >
            <LogOut class="w-4 h-4" />
            <span class="hidden sm:inline">退出</span>
          </button>
        </div>
      </div>
    </header>

    <!-- 主内容区 -->
    <main class="max-w-7xl mx-auto px-6 py-8">
      <!-- 欢迎卡片 -->
      <div class="bg-gradient-to-br from-primary to-info rounded-2xl p-8 text-white mb-8">
        <div class="flex items-start gap-4">
          <div class="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0">
            <Sparkles class="w-7 h-7" />
          </div>
          <div>
            <h2 class="text-2xl font-bold mb-2">
              欢迎回来，{{ userStore.userInfo?.username || '同学' }}！
            </h2>
            <p class="text-white/80">
              开始今天的学习吧，每一道题都是进步的阶梯。
            </p>
          </div>
        </div>
      </div>
      
      <!-- 功能入口 -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <!-- 开始答题 -->
        <div
          class="bg-bg-card rounded-xl p-6 shadow-sm border border-border hover:border-primary/30 hover:shadow-md transition-all cursor-pointer group"
          @click="goToExam"
        >
          <div class="w-12 h-12 bg-primary/10 rounded-xl flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
            <BookOpen class="w-6 h-6 text-primary" />
          </div>
          <h3 class="text-lg font-semibold text-text-primary mb-2">开始答题</h3>
          <p class="text-text-secondary text-sm">选择科目，开始随机抽题练习</p>
        </div>
        
        <!-- 错题本 -->
        <div
          class="bg-bg-card rounded-xl p-6 shadow-sm border border-border hover:border-warning/30 hover:shadow-md transition-all cursor-pointer group"
          @click="goToWrongQuestions"
        >
          <div class="w-12 h-12 bg-warning/10 rounded-xl flex items-center justify-center mb-4 group-hover:bg-warning/20 transition-colors">
            <FileX class="w-6 h-6 text-warning" />
          </div>
          <h3 class="text-lg font-semibold text-text-primary mb-2">错题本</h3>
          <p class="text-text-secondary text-sm">回顾错题，查漏补缺</p>
        </div>
        
        <!-- AI 评估 -->
        <div
          class="bg-bg-card rounded-xl p-6 shadow-sm border border-border hover:border-info/30 hover:shadow-md transition-all cursor-pointer group"
          @click="goToAiEvaluation"
        >
          <div class="w-12 h-12 bg-info/10 rounded-xl flex items-center justify-center mb-4 group-hover:bg-info/20 transition-colors">
            <Brain class="w-6 h-6 text-info" />
          </div>
          <h3 class="text-lg font-semibold text-text-primary mb-2">AI 评估</h3>
          <p class="text-text-secondary text-sm">智能分析薄弱点，获取学习建议</p>
        </div>
        
        <!-- 积分充值 -->
        <div
          class="bg-bg-card rounded-xl p-6 shadow-sm border border-border hover:border-success/30 hover:shadow-md transition-all cursor-pointer group"
          @click="goToPoints"
        >
          <div class="w-12 h-12 bg-success/10 rounded-xl flex items-center justify-center mb-4 group-hover:bg-success/20 transition-colors">
            <Coins class="w-6 h-6 text-success" />
          </div>
          <h3 class="text-lg font-semibold text-text-primary mb-2">积分管理</h3>
          <p class="text-text-secondary text-sm">查看积分余额和交易记录</p>
        </div>
        
        <!-- 学习统计 -->
        <div
          class="bg-bg-card rounded-xl p-6 shadow-sm border border-border hover:border-purple-500/30 hover:shadow-md transition-all cursor-pointer group"
          @click="goToStats"
        >
          <div class="w-12 h-12 bg-purple-500/10 rounded-xl flex items-center justify-center mb-4 group-hover:bg-purple-500/20 transition-colors">
            <BarChart3 class="w-6 h-6 text-purple-500" />
          </div>
          <h3 class="text-lg font-semibold text-text-primary mb-2">学习统计</h3>
          <p class="text-text-secondary text-sm">查看答题记录和学习进度</p>
        </div>
        
        <!-- 个人设置 -->
        <div
          class="bg-bg-card rounded-xl p-6 shadow-sm border border-border hover:border-text-secondary/30 hover:shadow-md transition-all cursor-pointer group"
          @click="goToSettings"
        >
          <div class="w-12 h-12 bg-text-secondary/10 rounded-xl flex items-center justify-center mb-4 group-hover:bg-text-secondary/20 transition-colors">
            <Settings class="w-6 h-6 text-text-secondary" />
          </div>
          <h3 class="text-lg font-semibold text-text-primary mb-2">个人设置</h3>
          <p class="text-text-secondary text-sm">修改个人信息和账户设置</p>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import {
  GraduationCap,
  User,
  LogOut,
  Sparkles,
  BookOpen,
  FileX,
  Brain,
  Coins,
  BarChart3,
  Settings,
  Shield,
} from 'lucide-vue-next'
import { useUserStore } from '@/stores/modules/user'
import { usePoints } from '@/composables/usePoints'

const router = useRouter()
const userStore = useUserStore()
const { balance, loadAccount } = usePoints()

const appTitle = import.meta.env.VITE_APP_TITLE || 'T2 Education'

const handleLogout = async () => {
  await userStore.logout()
  router.push('/login')
}

const goToPoints = () => {
  router.push('/points')
}

const goToAdmin = () => {
  router.push('/admin')
}

const goToExam = () => {
  router.push('/exam')
}

const goToWrongQuestions = () => {
  router.push('/wrong-questions')
}

const goToStats = () => {
  router.push('/stats')
}

const goToAiEvaluation = () => {
  router.push('/ai-evaluation')
}

const goToSettings = () => {
  router.push('/settings')
}

onMounted(async () => {
  // 确保用户信息已加载（页面刷新后需要重新获取）
  if (userStore.token && !userStore.userInfo) {
    await userStore.fetchUserInfo()
  }
  loadAccount()
})
</script>
