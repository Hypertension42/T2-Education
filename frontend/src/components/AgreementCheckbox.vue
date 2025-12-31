<template>
  <div class="agreement-checkbox">
    <div
      v-for="agreement in agreements"
      :key="agreement.id"
      class="flex items-start gap-3 py-2"
    >
      <input
        :id="`agreement-${agreement.id}`"
        type="checkbox"
        :checked="checkedIds.has(agreement.id)"
        class="mt-1 w-4 h-4 text-primary border-border rounded focus:ring-primary"
        @change="$emit('toggle', agreement.id)"
      />
      <label
        :for="`agreement-${agreement.id}`"
        class="text-sm text-text-secondary cursor-pointer"
      >
        <span>我已阅读并同意</span>
        <button
          type="button"
          class="text-primary hover:underline mx-1"
          @click.prevent="$emit('view', agreement)"
        >
          《{{ agreement.title }}》
        </button>
        <span v-if="agreement.isRequired" class="text-error text-xs">(必选)</span>
      </label>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Agreement } from '@/types/api'

defineProps<{
  agreements: Agreement[]
  checkedIds: Set<string>
}>()

defineEmits<{
  toggle: [agreementId: string]
  view: [agreement: Agreement]
}>()
</script>
