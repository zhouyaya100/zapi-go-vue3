<template>
  <transition name="dialog-scale">
    <n-dialog
      v-if="show"
      :show="show"
      preset="dialog"
      :title="title"
      :content="content"
      :type="danger ? 'error' : 'warning'"
      :positive-text="confirmText"
      :negative-text="cancelText"
      :mask-closable="false"
      @positive-click="handleConfirm"
      @negative-click="handleCancel"
      @close="handleCancel"
    />
  </transition>
</template>

<script setup lang="ts">
import { NDialog } from 'naive-ui'

withDefaults(defineProps<{
  show: boolean
  title?: string
  content?: string
  danger?: boolean
  confirmText?: string
  cancelText?: string
}>(), {
  title: 'Confirm',
  content: 'Are you sure?',
  danger: false,
  confirmText: 'Confirm',
  cancelText: 'Cancel',
})

const emit = defineEmits<{
  (e: 'confirm'): void
  (e: 'cancel'): void
  (e: 'update:show', val: boolean): void
}>()

function handleConfirm() {
  emit('confirm')
  emit('update:show', false)
}

function handleCancel() {
  emit('cancel')
  emit('update:show', false)
}
</script>

<style scoped>
.dialog-scale-enter-active {
  transition: all 0.2s ease;
}
.dialog-scale-leave-active {
  transition: all 0.15s ease;
}
.dialog-scale-enter-from,
.dialog-scale-leave-to {
  opacity: 0;
  transform: scale(0.9);
}
</style>
