<template>
  <div class="min-h-screen bg-bg-page flex">
    <!-- 左侧品牌区域 -->
    <div class="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary to-info p-12 flex-col justify-between">
      <div>
        <div class="flex items-center gap-3">
          <GraduationCap class="w-10 h-10 text-white" />
          <span class="text-2xl font-bold text-white">T2 Education</span>
        </div>
      </div>
      
      <div class="space-y-6">
        <h1 class="text-4xl font-bold text-white leading-tight">
          医学在职考研<br />在线学习平台
        </h1>
        <p class="text-white/80 text-lg max-w-md">
          专为医学方向同等学力学生打造，提供专业题库、智能AI评估、个性化学习建议。
        </p>
        <div class="flex items-center gap-8 text-white/90">
          <div class="flex items-center gap-2">
            <BookOpen class="w-5 h-5" />
            <span>海量题库</span>
          </div>
          <div class="flex items-center gap-2">
            <Brain class="w-5 h-5" />
            <span>AI评估</span>
          </div>
          <div class="flex items-center gap-2">
            <Target class="w-5 h-5" />
            <span>精准提升</span>
          </div>
        </div>
      </div>
      
      <p class="text-white/60 text-sm">
        © {{ currentYear }} T2 Education. All rights reserved.
      </p>
    </div>
    
    <!-- 右侧表单区域 -->
    <div class="flex-1 flex items-center justify-center p-6 lg:p-12">
      <div class="w-full max-w-md">
        <!-- 移动端Logo -->
        <div class="lg:hidden flex items-center gap-3 mb-8 justify-center">
          <GraduationCap class="w-8 h-8 text-primary" />
          <span class="text-xl font-bold text-text-primary">T2 Education</span>
        </div>
        
        <slot />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { GraduationCap, BookOpen, Brain, Target } from 'lucide-vue-next'

const currentYear = computed(() => new Date().getFullYear())
</script>
