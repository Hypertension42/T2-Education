<template>
  <RouterView />
  
  <!-- 全局协议重签弹窗 -->
  <AgreementResignModal
    :visible="showResignModal"
    :codes="userStore.requireAgreements"
    @close="showResignModal = false"
    @signed="handleAgreementSigned"
  />
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import AgreementResignModal from '@/components/AgreementResignModal.vue'
import { useUserStore } from '@/stores/modules/user'

const route = useRoute()
const userStore = useUserStore()

const showResignModal = ref(false)

// 监听是否需要重签协议
watch(
  () => userStore.needsAgreementResign,
  (needs) => {
    if (needs) {
      showResignModal.value = true
    }
  }
)

// 处理登录后的协议重签
watch(
  () => route.query.resignAgreement,
  (resign) => {
    if (resign === 'true' && userStore.needsAgreementResign) {
      showResignModal.value = true
    }
  },
  { immediate: true }
)

// 协议签署完成
const handleAgreementSigned = () => {
  showResignModal.value = false
}

// 应用启动时恢复用户状态
onMounted(async () => {
  if (userStore.token && !userStore.userInfo) {
    await userStore.fetchUserInfo()
  }
})
</script>
