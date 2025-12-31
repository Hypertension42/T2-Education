<template>
  <Teleport to="body">
    <div
      v-if="visible"
      class="fixed inset-0 z-50 flex items-center justify-center"
    >
      <!-- 遮罩层 -->
      <div
        class="absolute inset-0 bg-black/50"
        @click="$emit('close')"
      />
      
      <!-- 弹窗内容 -->
      <div class="relative bg-bg-card rounded-2xl shadow-lg w-full max-w-4xl max-h-[90vh] mx-4 flex flex-col">
        <!-- 头部 -->
        <div class="flex items-center justify-between px-6 py-4 border-b border-border flex-shrink-0">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
              <FileText class="w-5 h-5 text-primary" />
            </div>
            <div>
              <h3 class="text-lg font-semibold text-text-primary">
                {{ agreement?.title }}
              </h3>
              <p class="text-sm text-text-secondary">请仔细阅读以下协议内容</p>
            </div>
          </div>
          <button
            type="button"
            class="text-text-secondary hover:text-text-primary transition-colors p-2 hover:bg-bg-page rounded-lg"
            @click="$emit('close')"
          >
            <X class="w-5 h-5" />
          </button>
        </div>
        
        <!-- 内容区域 -->
        <div class="flex-1 overflow-y-auto px-6 py-4">
          <AgreementViewer v-if="agreement" :agreement="agreement" />
        </div>
        
        <!-- 底部 -->
        <div class="flex justify-end px-6 py-4 border-t border-border bg-bg-page/50 flex-shrink-0">
          <button
            type="button"
            class="px-6 py-2.5 bg-primary text-white font-medium rounded-lg hover:bg-primary-hover transition-colors flex items-center gap-2"
            @click="$emit('close')"
          >
            <CheckCircle class="w-4 h-4" />
            我已阅读
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { X, FileText, CheckCircle } from 'lucide-vue-next'
import AgreementViewer from './AgreementViewer.vue'
import type { Agreement } from '@/types/api'

defineProps<{
  visible: boolean
  agreement: Agreement | null
}>()

defineEmits<{
  close: []
}>()
</script>
