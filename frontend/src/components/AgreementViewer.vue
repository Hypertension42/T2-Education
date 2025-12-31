<template>
  <div class="agreement-viewer">
    <!-- 关键要点摘要卡片 -->
    <div v-if="keySummary.length > 0" class="bg-gradient-to-r from-primary/5 to-info/5 rounded-xl p-4 mb-5 border border-primary/10">
      <h3 class="text-sm font-semibold text-text-primary mb-3 flex items-center gap-2">
        <Lightbulb class="w-4 h-4 text-warning" />
        关键要点
      </h3>
      <div class="grid gap-2">
        <div
          v-for="(point, index) in keySummary"
          :key="index"
          class="flex items-start gap-2 text-sm text-text-secondary"
        >
          <CheckCircle2 class="w-4 h-4 text-success flex-shrink-0 mt-0.5" />
          <span>{{ point }}</span>
        </div>
      </div>
    </div>
    
    <!-- 协议正文内容 - 已通过 DOMPurify 进行 XSS 防护 -->
    <!-- eslint-disable vue/no-v-html -->
    <div
      class="agreement-content"
      v-html="sanitizedContent"
    />
    <!-- eslint-enable vue/no-v-html -->
    
    <!-- 底部信息 -->
    <div class="mt-6 pt-4 border-t border-border flex items-center justify-between text-xs text-text-disabled">
      <span>版本 {{ agreement.version }}</span>
      <span v-if="agreement.publishedAt">{{ formatDate(agreement.publishedAt) }} 发布</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Lightbulb, CheckCircle2 } from 'lucide-vue-next'
import DOMPurify from 'dompurify'
import type { Agreement, AgreementCode } from '@/types/api'

const props = defineProps<{
  agreement: Agreement
}>()

// 关键要点摘要
const keySummary = computed<string[]>(() => {
  const summaryMap: Record<AgreementCode, string[]> = {
    user_service: [
      '本平台提供医学题库练习、AI智能评估等在线学习服务',
      '请妥善保管账户信息，不得转让或借用给他人',
      '禁止复制、传播平台内容或使用自动化程序获取数据',
      '本平台不对学习效果作出绝对保证',
    ],
    privacy_policy: [
      '我们收集必要的个人信息以提供服务（用户名、邮箱等）',
      '您的密码经过加密存储，我们不会明文保存',
      '未经您同意，不会与第三方共享您的个人信息',
      '您有权查阅、更正、删除您的个人信息',
    ],
    payment_service: [
      '积分为虚拟商品，购买后永久有效',
      '答题消耗1积分/题，AI评估消耗10积分/次',
      '除特殊情况外，积分购买后不支持退款',
      '请在正式购买前确认您已理解本协议',
    ],
  }
  return summaryMap[props.agreement.code] || []
})

// 格式化日期
const formatDate = (dateStr: string | null): string => {
  if (!dateStr) return ''
  const date = new Date(dateStr)
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

// 内容安全处理 - 使用 DOMPurify 进行 XSS 防护
const sanitizedContent = computed(() => {
  if (!props.agreement.content) return ''
  
  return DOMPurify.sanitize(props.agreement.content, {
    ALLOWED_TAGS: ['h2', 'h3', 'h4', 'p', 'ul', 'ol', 'li', 'strong', 'em', 'a', 'table', 'thead', 'tbody', 'tr', 'th', 'td', 'hr', 'br', 'span', 'div'],
    ALLOWED_ATTR: ['href', 'target', 'rel', 'class', 'style'],
    ALLOW_DATA_ATTR: false,
  })
})
</script>

<style scoped>
.agreement-content {
  font-size: 13px;
  line-height: 1.8;
  color: var(--color-text-secondary);
}

/* 二级标题 */
:deep(h2) {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin-top: 2rem;
  margin-bottom: 1rem;
  padding-bottom: 0.5rem;
  border-bottom: 1px solid var(--color-border);
}

/* 三级标题 */
:deep(h3) {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin-top: 1.5rem;
  margin-bottom: 0.75rem;
}

/* 四级标题 */
:deep(h4) {
  font-size: 14px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin-top: 1.25rem;
  margin-bottom: 0.5rem;
}

/* 段落 - 首行缩进 */
:deep(p) {
  text-indent: 2em;
  margin: 0.75rem 0;
  text-align: justify;
}

/* 紧跟标题的段落不缩进 */
:deep(h2 + p),
:deep(h3 + p),
:deep(h4 + p) {
  text-indent: 0;
}

/* 列表 */
:deep(ul),
:deep(ol) {
  margin: 0.75rem 0;
  padding-left: 2em;
}

:deep(li) {
  margin: 0.4rem 0;
}

/* 加粗文字 */
:deep(strong) {
  color: var(--color-text-primary);
  font-weight: 600;
}

/* 表格样式 */
:deep(table) {
  width: 100%;
  border-collapse: collapse;
  border: 1px solid var(--color-border);
  border-radius: 8px;
  overflow: hidden;
  margin: 1rem 0;
  font-size: 12px;
}

:deep(th) {
  background: var(--color-bg-page);
  padding: 0.5rem 0.75rem;
  text-align: left;
  font-weight: 600;
  color: var(--color-text-primary);
  border: 1px solid var(--color-border);
}

:deep(td) {
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--color-border);
}

/* 链接 */
:deep(a) {
  color: var(--color-primary);
  text-decoration: none;
}

:deep(a:hover) {
  text-decoration: underline;
}

/* 分隔线 */
:deep(hr) {
  border: none;
  border-top: 1px solid var(--color-border);
  margin: 1.5rem 0;
}

/* 警告框样式 */
:deep(p[style*="background-color"]) {
  border-radius: 8px;
  font-size: 12px;
  text-indent: 0;
  padding: 0.75rem 1rem;
}
</style>
