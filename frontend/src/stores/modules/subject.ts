import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getSubjects } from '@/api/subject'
import type { Subject } from '@/types/api'

export const useSubjectStore = defineStore('subject', () => {
  // 状态
  const subjects = ref<Subject[]>([])
  const currentSubject = ref<Subject | null>(null)
  const loading = ref(false)

  // 获取科目列表
  const fetchSubjects = async () => {
    loading.value = true
    try {
      const response = await getSubjects()
      // 管理员接口返回分页格式 { data: [...], total, ... }
      subjects.value = response.data?.data || response.data || []
      return { success: true }
    } catch (error) {
      return { success: false, error }
    } finally {
      loading.value = false
    }
  }

  // 设置当前科目
  const setCurrentSubject = (subject: Subject) => {
    currentSubject.value = subject
  }

  // 根据ID获取科目
  const getSubjectById = (id: string) => {
    return subjects.value.find((s) => s.id === id)
  }

  return {
    subjects,
    currentSubject,
    loading,
    fetchSubjects,
    setCurrentSubject,
    getSubjectById,
  }
})
