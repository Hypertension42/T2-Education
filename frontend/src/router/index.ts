import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/stores/modules/user'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    // ==================== 用户端路由 ====================
    {
      path: '/',
      name: 'home',
      component: () => import('@/views/HomeView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/auth/LoginView.vue'),
      meta: { guest: true },
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('@/views/auth/RegisterView.vue'),
      meta: { guest: true },
    },
    {
      path: '/forgot-password',
      name: 'forgot-password',
      component: () => import('@/views/auth/ForgotPasswordView.vue'),
      meta: { guest: true },
    },
    {
      path: '/points',
      name: 'points',
      component: () => import('@/views/PointsCenterView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/payment',
      name: 'payment',
      component: () => import('@/views/PaymentView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/payment/result',
      name: 'payment-result',
      component: () => import('@/views/PaymentResultView.vue'),
    },
    {
      path: '/orders',
      name: 'orders',
      component: () => import('@/views/OrdersView.vue'),
      meta: { requiresAuth: true },
    },

    // ==================== 考试相关路由 ====================
    {
      path: '/exam',
      name: 'exam-main',
      component: () => import('@/views/exam/ExamMainView.vue'),
      meta: { requiresAuth: true },
    },
    {
      path: '/exam/result/:id',
      name: 'exam-result',
      component: () => import('@/views/exam/ExamResultView.vue'),
      meta: { requiresAuth: true },
    },

    // ==================== 错题集路由 ====================
    {
      path: '/wrong-questions',
      name: 'wrong-questions',
      component: () => import('@/views/WrongQuestionsView.vue'),
      meta: { requiresAuth: true },
    },

    // ==================== 学习统计路由 ====================
    {
      path: '/stats',
      name: 'learning-stats',
      component: () => import('@/views/LearningStatsView.vue'),
      meta: { requiresAuth: true },
    },

    // ==================== AI 评估路由 ====================
    {
      path: '/ai-evaluation',
      name: 'ai-evaluation',
      component: () => import('@/views/AiEvaluationView.vue'),
      meta: { requiresAuth: true },
    },

    // ==================== 个人设置路由 ====================
    {
      path: '/settings',
      name: 'settings',
      component: () => import('@/views/SettingsView.vue'),
      meta: { requiresAuth: true },
    },

    // ==================== 管理员路由 ====================
    {
      path: '/admin',
      component: () => import('@/layouts/AdminLayout.vue'),
      meta: { requiresAuth: true, requiresAdmin: true },
      children: [
        {
          path: '',
          name: 'admin-dashboard',
          component: () => import('@/views/admin/DashboardView.vue'),
        },
        {
          path: 'users',
          name: 'admin-users',
          component: () => import('@/views/admin/UsersView.vue'),
        },
        {
          path: 'questions',
          name: 'admin-questions',
          component: () => import('@/views/admin/QuestionsView.vue'),
        },
        {
          path: 'subjects',
          name: 'admin-subjects',
          component: () => import('@/views/admin/SubjectsView.vue'),
        },
        {
          path: 'subjects/:id',
          name: 'admin-subject-detail',
          component: () => import('@/views/admin/SubjectDetailView.vue'),
        },
        {
          path: 'points',
          name: 'admin-points',
          component: () => import('@/views/admin/PointsView.vue'),
        },
        {
          path: 'orders',
          name: 'admin-orders',
          component: () => import('@/views/admin/OrdersView.vue'),
        },
        {
          path: 'settings',
          name: 'admin-settings',
          component: () => import('@/views/admin/SettingsView.vue'),
        },
        {
          path: 'question-import',
          name: 'admin-question-import',
          component: () => import('@/views/admin/QuestionImportView.vue'),
        },
        {
          path: 'question-import/:id',
          name: 'admin-question-import-detail',
          component: () => import('@/views/admin/QuestionImportDetailView.vue'),
        },
      ],
    },
  ],
})

// 路由守卫
router.beforeEach(async (to, _from, next) => {
  const token = localStorage.getItem('token')
  const isAuthenticated = !!token

  // 需要登录的页面
  if (to.meta.requiresAuth && !isAuthenticated) {
    next({ name: 'login', query: { redirect: to.fullPath } })
    return
  }

  // 已登录用户访问登录/注册页面，重定向到首页
  if (to.meta.guest && isAuthenticated) {
    next({ name: 'home' })
    return
  }

  // 需要认证的页面：确保用户信息已加载
  if (to.meta.requiresAuth && isAuthenticated) {
    const userStore = useUserStore()

    // 如果没有用户信息，先尝试获取
    if (!userStore.userInfo) {
      try {
        await userStore.fetchUserInfo()
      } catch {
        next({ name: 'login', query: { redirect: to.fullPath } })
        return
      }
    }

    // 管理员权限检查
    if (to.meta.requiresAdmin && !userStore.isAdmin) {
      alert('权限不足，需要管理员权限')
      next({ name: 'home' })
      return
    }
  }

  next()
})

export default router
