<template>
  <div class="min-h-screen bg-bg-page flex">
    <!-- 侧边栏 -->
    <aside class="w-64 bg-bg-card border-r border-border flex flex-col">
      <!-- Logo -->
      <div class="h-16 flex items-center gap-3 px-6 border-b border-border">
        <Shield class="w-8 h-8 text-primary" />
        <span class="text-lg font-semibold text-text-primary">管理后台</span>
      </div>

      <!-- 导航菜单 -->
      <nav class="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
        <router-link
          v-for="item in menuItems"
          :key="item.path"
          :to="item.path"
          class="flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors"
          :class="isActiveRoute(item.path) 
            ? 'bg-primary/10 text-primary font-medium' 
            : 'text-text-secondary hover:bg-bg-page hover:text-text-primary'"
        >
          <component :is="item.icon" class="w-5 h-5" />
          <span>{{ item.name }}</span>
        </router-link>
      </nav>

      <!-- 底部操作 -->
      <div class="p-4 border-t border-border">
        <button
          type="button"
          class="w-full flex items-center justify-center gap-2 px-4 py-2 bg-bg-page text-text-secondary hover:text-primary rounded-lg transition-colors"
          @click="goToUserSide"
        >
          <Home class="w-4 h-4" />
          <span>返回用户端</span>
        </button>
      </div>
    </aside>

    <!-- 主内容区 -->
    <div class="flex-1 flex flex-col">
      <!-- 顶部导航 -->
      <header class="h-16 bg-bg-card border-b border-border flex items-center justify-between px-6">
        <h1 class="text-lg font-semibold text-text-primary">{{ pageTitle }}</h1>

        <!-- 用户信息 -->
        <div class="flex items-center gap-4">
          <div v-if="userStore.userInfo" class="flex items-center gap-3">
            <div class="w-9 h-9 bg-primary/10 rounded-full flex items-center justify-center">
              <User class="w-5 h-5 text-primary" />
            </div>
            <div class="hidden sm:block">
              <p class="text-sm font-medium text-text-primary">{{ userStore.userInfo.username }}</p>
              <p class="text-xs text-text-secondary">管理员</p>
            </div>
          </div>

          <button
            type="button"
            class="flex items-center gap-2 px-3 py-2 text-text-secondary hover:text-error hover:bg-error/5 rounded-lg transition-colors"
            @click="handleLogout"
          >
            <LogOut class="w-4 h-4" />
            <span class="hidden sm:inline">退出</span>
          </button>
        </div>
      </header>

      <!-- 页面内容 -->
      <main class="flex-1 p-6 overflow-auto">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import {
  Shield,
  Home,
  User,
  LogOut,
  LayoutDashboard,
  Users,
  FileText,
  BookOpen,
  Coins,
  ShoppingCart,
  Settings,
  Upload,
} from 'lucide-vue-next'
import { useUserStore } from '@/stores/modules/user'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

// 导航菜单项
const menuItems = [
  { name: '仪表盘', path: '/admin', icon: LayoutDashboard },
  { name: '用户管理', path: '/admin/users', icon: Users },
  { name: '试题录入', path: '/admin/question-import', icon: Upload },
  { name: '题库管理', path: '/admin/questions', icon: BookOpen },
  { name: '科目管理', path: '/admin/subjects', icon: FileText },
  { name: '积分管理', path: '/admin/points', icon: Coins },
  { name: '订单管理', path: '/admin/orders', icon: ShoppingCart },
  { name: '系统设置', path: '/admin/settings', icon: Settings },
]

// 判断路由是否激活
const isActiveRoute = (path: string) => {
  // 对于仪表盘（/admin），只有完全匹配时才高亮
  if (path === '/admin') {
    return route.path === '/admin'
  }
  // 对于其他路由，检查是否以该路径开头
  return route.path.startsWith(path)
}

// 当前页面标题
const pageTitle = computed(() => {
  const current = menuItems.find((item) => isActiveRoute(item.path))
  return current?.name || '管理后台'
})

// 返回用户端
const goToUserSide = () => {
  router.push('/')
}

// 退出登录
const handleLogout = async () => {
  await userStore.logout()
  router.push('/login')
}
</script>
