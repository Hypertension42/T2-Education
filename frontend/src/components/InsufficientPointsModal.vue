<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="show" class="modal-overlay" @click="handleClose">
        <div class="modal-container" @click.stop>
          <div class="modal-header">
            <div class="icon-warning">⚠️</div>
            <h3>积分不足</h3>
          </div>

          <div class="modal-body">
            <div class="balance-info">
              <div class="info-row">
                <span class="label">当前余额</span>
                <span class="value current">{{ currentBalance }} 积分</span>
              </div>
              <div class="info-row">
                <span class="label">所需积分</span>
                <span class="value required">{{ requiredPoints }} 积分</span>
              </div>
              <div class="info-row shortage">
                <span class="label">还差</span>
                <span class="value">{{ shortage }} 积分</span>
              </div>
            </div>

            <p class="message">{{ message || '您的积分不足,请充值后继续使用' }}</p>

            <div class="action-buttons">
              <button class="btn btn-secondary" @click="handleClose">
                稍后再说
              </button>
              <button class="btn btn-primary" @click="handleRecharge">
                立即充值
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'

interface Props {
  show: boolean
  currentBalance: number
  requiredPoints: number
  message?: string
}

interface Emits {
  (e: 'update:show', value: boolean): void
  (e: 'recharge'): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()
const router = useRouter()

const shortage = computed(() => {
  return Math.max(0, props.requiredPoints - props.currentBalance)
})

const handleClose = () => {
  emit('update:show', false)
}

const handleRecharge = () => {
  handleClose()
  emit('recharge')
  // 跳转到积分购买页面
  router.push('/points/purchase')
}
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 20px;
}

.modal-container {
  background: white;
  border-radius: 16px;
  max-width: 420px;
  width: 100%;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1),
    0 10px 10px -5px rgba(0, 0, 0, 0.04);
  animation: slideUp 0.3s ease-out;
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.modal-header {
  padding: 24px 24px 16px;
  text-align: center;
}

.icon-warning {
  font-size: 48px;
  margin-bottom: 12px;
}

.modal-header h3 {
  font-size: 20px;
  font-weight: 600;
  color: #1a1a1a;
  margin: 0;
}

.modal-body {
  padding: 0 24px 24px;
}

.balance-info {
  background: #f9fafb;
  border-radius: 12px;
  padding: 16px;
  margin-bottom: 20px;
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
}

.info-row:not(:last-child) {
  border-bottom: 1px solid #e5e7eb;
}

.info-row.shortage {
  margin-top: 8px;
  padding-top: 12px;
  border-top: 2px solid #ef4444;
}

.label {
  font-size: 14px;
  color: #6b7280;
}

.value {
  font-size: 16px;
  font-weight: 600;
  color: #1a1a1a;
}

.value.current {
  color: #10b981;
}

.value.required {
  color: #f59e0b;
}

.info-row.shortage .value {
  color: #ef4444;
  font-size: 18px;
}

.message {
  text-align: center;
  color: #6b7280;
  font-size: 14px;
  line-height: 1.5;
  margin: 0 0 20px;
}

.action-buttons {
  display: flex;
  gap: 12px;
}

.btn {
  flex: 1;
  padding: 12px 24px;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.btn-secondary {
  background: #f3f4f6;
  color: #374151;
}

.btn-secondary:hover {
  background: #e5e7eb;
}

.btn-primary {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
}

.btn-primary:hover {
  box-shadow: 0 6px 16px rgba(102, 126, 234, 0.4);
  transform: translateY(-1px);
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.3s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

@media (max-width: 480px) {
  .modal-container {
    margin: 0 16px;
  }

  .action-buttons {
    flex-direction: column;
  }

  .btn {
    width: 100%;
  }
}
</style>
