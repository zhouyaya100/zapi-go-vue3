<template>
  <n-modal
    :show="show"
    preset="card"
    :title="title"
    style="max-width: 420px; width: 90vw"
    :mask-closable="false"
    class="amount-modal"
    @update:show="$emit('update:show', $event)"
  >
    <div class="amount-modal__body">
      <n-form-item :label="t('quota')">
        <n-input-number
          v-model:value="amount"
          :min="min"
          :max="max"
          :placeholder="t('enterAmount')"
          clearable
          autofocus
          style="width: 100%"
          @keyup.enter="handleConfirm"
        >
          <template #suffix>
            <span style="color: var(--n-text-color-3)">tokens</span>
          </template>
        </n-input-number>
      </n-form-item>
      <div v-if="max" class="amount-modal__hint">
        {{ t('quota') }}: {{ min.toLocaleString() }} — {{ max?.toLocaleString() }}
      </div>
    </div>
    <template #action>
      <n-space justify="end">
        <n-button @click="handleCancel">{{ t('cancel') }}</n-button>
        <n-button type="primary" :disabled="!isValid" @click="handleConfirm">{{ t('confirm') }}</n-button>
      </n-space>
    </template>
  </n-modal>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { NModal, NFormItem, NInputNumber, NButton, NSpace } from 'naive-ui'
import { useI18n } from '@/locales'

const props = withDefaults(defineProps<{
  show: boolean
  title?: string
  min?: number
  max?: number
}>(), {
  title: 'Amount',
  min: 1,
})

const emit = defineEmits<{
  (e: 'confirm', amount: number): void
  (e: 'cancel'): void
  (e: 'update:show', val: boolean): void
}>()

const { t } = useI18n()
const amount = ref<number | null>(null)

const isValid = computed(() => {
  return amount.value !== null && amount.value !== undefined && amount.value >= props.min && (props.max == null || amount.value <= props.max)
})

function handleConfirm() {
  if (!isValid.value || amount.value === null) return
  emit('confirm', amount.value)
  emit('update:show', false)
}

function handleCancel() {
  emit('cancel')
  emit('update:show', false)
}

watch(() => props.show, (val) => {
  if (val) amount.value = null
})
</script>

<style scoped>
.amount-modal__body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.amount-modal__hint {
  font-size: 12px;
  color: var(--n-text-color-3);
}
</style>
