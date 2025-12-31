<template>
  <div class="space-y-6">
    <!-- 基本设置 -->
    <div class="bg-bg-card rounded-xl border border-border">
      <div class="px-6 py-4 border-b border-border">
        <h3 class="text-lg font-semibold text-text-primary">基本设置</h3>
        <p class="text-sm text-text-secondary mt-1">配置系统的基本参数</p>
      </div>
      <div class="p-6 space-y-6">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label class="block text-sm font-medium text-text-secondary mb-2">系统名称</label>
            <input
              v-model="settings.siteName"
              type="text"
              class="w-full px-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-text-secondary mb-2">系统描述</label>
            <input
              v-model="settings.siteDescription"
              type="text"
              class="w-full px-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary focus:outline-none focus:border-primary"
            />
          </div>
        </div>
        <div>
          <label class="block text-sm font-medium text-text-secondary mb-2">联系邮箱</label>
          <input
            v-model="settings.contactEmail"
            type="email"
            class="w-full px-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary focus:outline-none focus:border-primary max-w-md"
          />
        </div>
      </div>
    </div>

    <!-- 积分设置 -->
    <div class="bg-bg-card rounded-xl border border-border">
      <div class="px-6 py-4 border-b border-border">
        <h3 class="text-lg font-semibold text-text-primary">积分设置</h3>
        <p class="text-sm text-text-secondary mt-1">配置积分消耗和赠送规则</p>
      </div>
      <div class="p-6 space-y-6">
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label class="block text-sm font-medium text-text-secondary mb-2">答题消耗积分</label>
            <input
              v-model.number="settings.answerCost"
              type="number"
              min="0"
              class="w-full px-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-text-secondary mb-2">AI评估消耗积分</label>
            <input
              v-model.number="settings.aiEvaluationCost"
              type="number"
              min="0"
              class="w-full px-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label class="block text-sm font-medium text-text-secondary mb-2">注册赠送积分</label>
            <input
              v-model.number="settings.registerBonus"
              type="number"
              min="0"
              class="w-full px-4 py-2 bg-bg-page border border-border rounded-lg text-text-primary focus:outline-none focus:border-primary"
            />
          </div>
        </div>
      </div>
    </div>

    <!-- 功能开关 -->
    <div class="bg-bg-card rounded-xl border border-border">
      <div class="px-6 py-4 border-b border-border">
        <h3 class="text-lg font-semibold text-text-primary">功能开关</h3>
        <p class="text-sm text-text-secondary mt-1">控制系统功能的启用状态</p>
      </div>
      <div class="p-6 space-y-4">
        <div class="flex items-center justify-between py-3 border-b border-border">
          <div>
            <p class="text-text-primary font-medium">开放注册</p>
            <p class="text-sm text-text-secondary">允许新用户注册账号</p>
          </div>
          <label class="relative inline-flex items-center cursor-pointer">
            <input v-model="settings.allowRegistration" type="checkbox" class="sr-only peer" />
            <div class="w-11 h-6 bg-text-secondary/20 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
          </label>
        </div>
        <div class="flex items-center justify-between py-3 border-b border-border">
          <div>
            <p class="text-text-primary font-medium">AI 评估功能</p>
            <p class="text-sm text-text-secondary">允许用户使用 AI 学习建议功能</p>
          </div>
          <label class="relative inline-flex items-center cursor-pointer">
            <input v-model="settings.enableAiEvaluation" type="checkbox" class="sr-only peer" />
            <div class="w-11 h-6 bg-text-secondary/20 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
          </label>
        </div>
        <div class="flex items-center justify-between py-3">
          <div>
            <p class="text-text-primary font-medium">维护模式</p>
            <p class="text-sm text-text-secondary">开启后普通用户无法访问系统</p>
          </div>
          <label class="relative inline-flex items-center cursor-pointer">
            <input v-model="settings.maintenanceMode" type="checkbox" class="sr-only peer" />
            <div class="w-11 h-6 bg-text-secondary/20 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-error"></div>
          </label>
        </div>
      </div>
    </div>

    <!-- 危险操作 -->
    <div class="bg-bg-card rounded-xl border border-error/30">
      <div class="px-6 py-4 border-b border-error/30">
        <h3 class="text-lg font-semibold text-error">危险操作</h3>
        <p class="text-sm text-text-secondary mt-1">这些操作不可逆，请谨慎使用</p>
      </div>
      <div class="p-6 space-y-4">
        <div class="flex items-center justify-between">
          <div>
            <p class="text-text-primary font-medium">清空错题记录</p>
            <p class="text-sm text-text-secondary">删除所有用户的错题本数据</p>
          </div>
          <button
            type="button"
            class="px-4 py-2 border border-error text-error rounded-lg hover:bg-error/5 transition-colors"
            @click="showClearWrongQuestionsModal = true"
          >
            清空
          </button>
        </div>
        <div class="flex items-center justify-between">
          <div>
            <p class="text-text-primary font-medium">重置答题统计</p>
            <p class="text-sm text-text-secondary">将所有题目的答题次数和正确率归零</p>
          </div>
          <button
            type="button"
            class="px-4 py-2 border border-error text-error rounded-lg hover:bg-error/5 transition-colors"
            @click="showResetStatsModal = true"
          >
            重置
          </button>
        </div>
      </div>
    </div>

    <!-- 保存按钮 -->
    <div class="flex justify-end">
      <button
        type="button"
        class="flex items-center gap-2 px-6 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
        :disabled="saving"
        @click="saveSettings"
      >
        <Save class="w-4 h-4" />
        {{ saving ? '保存中...' : '保存设置' }}
      </button>
    </div>

    <!-- 清空错题确认弹窗 -->
    <div
      v-if="showClearWrongQuestionsModal"
      class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      @click.self="showClearWrongQuestionsModal = false"
    >
      <div class="bg-bg-card rounded-xl p-6 w-full max-w-sm mx-4 shadow-xl">
        <h3 class="text-lg font-semibold text-error mb-2">确认清空</h3>
        <p class="text-text-secondary mb-6">确定要清空所有用户的错题记录吗？此操作不可撤销。</p>
        <div class="flex items-center justify-end gap-3">
          <button
            type="button"
            class="px-4 py-2 text-text-secondary hover:text-text-primary transition-colors"
            @click="showClearWrongQuestionsModal = false"
          >
            取消
          </button>
          <button
            type="button"
            class="px-4 py-2 bg-error text-white rounded-lg hover:bg-error/90 transition-colors"
            @click="handleClearWrongQuestions"
          >
            确认清空
          </button>
        </div>
      </div>
    </div>

    <!-- 重置统计确认弹窗 -->
    <div
      v-if="showResetStatsModal"
      class="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
      @click.self="showResetStatsModal = false"
    >
      <div class="bg-bg-card rounded-xl p-6 w-full max-w-sm mx-4 shadow-xl">
        <h3 class="text-lg font-semibold text-error mb-2">确认重置</h3>
        <p class="text-text-secondary mb-6">确定要重置所有题目的答题统计吗？此操作不可撤销。</p>
        <div class="flex items-center justify-end gap-3">
          <button
            type="button"
            class="px-4 py-2 text-text-secondary hover:text-text-primary transition-colors"
            @click="showResetStatsModal = false"
          >
            取消
          </button>
          <button
            type="button"
            class="px-4 py-2 bg-error text-white rounded-lg hover:bg-error/90 transition-colors"
            @click="handleResetStats"
          >
            确认重置
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive } from 'vue'
import { Save } from 'lucide-vue-next'

// 设置状态
const saving = ref(false)
const showClearWrongQuestionsModal = ref(false)
const showResetStatsModal = ref(false)

// 设置数据（模拟数据，实际应从后端获取）
const settings = reactive({
  siteName: 'T2 Education',
  siteDescription: '医学同等学力在线学习平台',
  contactEmail: 'support@t2education.com',
  answerCost: 1,
  aiEvaluationCost: 10,
  registerBonus: 100,
  allowRegistration: true,
  enableAiEvaluation: true,
  maintenanceMode: false,
})

// 保存设置
const saveSettings = async () => {
  saving.value = true
  try {
    // TODO: 调用后端 API 保存设置
    await new Promise((resolve) => setTimeout(resolve, 1000))
    alert('设置保存成功')
  } catch (error) {
    console.error('Failed to save settings:', error)
    alert('保存失败，请重试')
  } finally {
    saving.value = false
  }
}

// 清空错题记录
const handleClearWrongQuestions = async () => {
  try {
    // TODO: 调用后端 API
    await new Promise((resolve) => setTimeout(resolve, 500))
    showClearWrongQuestionsModal.value = false
    alert('错题记录已清空')
  } catch (error) {
    console.error('Failed to clear wrong questions:', error)
    alert('操作失败，请重试')
  }
}

// 重置答题统计
const handleResetStats = async () => {
  try {
    // TODO: 调用后端 API
    await new Promise((resolve) => setTimeout(resolve, 500))
    showResetStatsModal.value = false
    alert('答题统计已重置')
  } catch (error) {
    console.error('Failed to reset stats:', error)
    alert('操作失败，请重试')
  }
}
</script>
