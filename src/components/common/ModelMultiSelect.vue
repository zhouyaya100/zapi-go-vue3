<template>
  <div class="model-multi-select" :class="{ 'model-multi-select--disabled': disabled }">
    <n-checkbox
      :checked="isAll"
      :disabled="disabled"
      class="model-multi-select__all-toggle"
      @update:checked="handleToggleAll"
    >
      {{ t('allModels') }}
      <span class="model-multi-select__all-hint">({{ t('emptyAllModels') }})</span>
    </n-checkbox>
    <transition name="slide-down">
      <div v-if="!isAll" class="model-multi-select__body">
        <n-input
          v-model:value="searchQuery"
          :placeholder="t('filterModel')"
          clearable
          size="small"
          class="model-multi-select__search"
          :disabled="disabled"
        >
          <template #prefix>
            <span style="opacity: 0.5">🔍</span>
          </template>
        </n-input>
        <n-checkbox
          :checked="isAllVisibleChecked"
          :indeterminate="isSomeVisibleChecked"
          :disabled="disabled"
          class="model-multi-select__select-visible"
          @update:checked="handleSelectAllVisible"
        >
          {{ t('selectAll') }}
        </n-checkbox>
        <div class="model-multi-select__list">
          <template v-if="filteredModels.length > 0">
            <n-checkbox
              v-for="model in filteredModels"
              :key="model"
              :checked="selectedSet.has(model)"
              :disabled="disabled"
              class="model-multi-select__item"
              @update:checked="(val: boolean) => handleToggle(model, val)"
            >
              <n-tag size="small" :type="selectedSet.has(model) ? 'success' : 'default'" round>
                {{ model }}
              </n-tag>
            </n-checkbox>
          </template>
          <div v-else class="model-multi-select__empty">{{ t('noModels') }}</div>
        </div>
        <div class="model-multi-select__count">
          {{ t('selected') }}: {{ selectedSet.size }} / {{ allModels.length }}
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { NCheckbox, NInput, NTag } from 'naive-ui'
import { useI18n } from '@/locales'

const props = withDefaults(defineProps<{
  modelValue: string
  allModels: string[]
  disabled?: boolean
}>(), {
  disabled: false,
  modelValue: '',
})

const emit = defineEmits<{
  (e: 'update:modelValue', val: string): void
}>()

const { t } = useI18n()
const searchQuery = ref('')

const selectedSet = computed(() => {
  if (!props.modelValue || props.modelValue.trim() === '') return new Set<string>()
  return new Set(props.modelValue.split(',').map(s => s.trim()).filter(Boolean))
})

const isAll = computed(() => !props.modelValue || props.modelValue.trim() === '')

const searchLower = computed(() => searchQuery.value.trim().toLowerCase())
const filteredModels = computed(() => {
  if (!searchLower.value) return props.allModels
  return props.allModels.filter(m => m.toLowerCase().includes(searchLower.value))
})

const isAllVisibleChecked = computed(() => {
  if (filteredModels.value.length === 0) return false
  return filteredModels.value.every(m => selectedSet.value.has(m))
})

const isSomeVisibleChecked = computed(() => {
  if (filteredModels.value.length === 0) return false
  const some = filteredModels.value.some(m => selectedSet.value.has(m))
  return some && !isAllVisibleChecked.value
})

function handleToggleAll(checked: boolean) {
  if (checked) {
    emit('update:modelValue', '')
  } else {
    emit('update:modelValue', props.allModels.join(','))
  }
}

function handleToggle(model: string, checked: boolean) {
  const set = new Set(selectedSet.value)
  if (checked) set.add(model)
  else set.delete(model)
  const result = Array.from(set).sort().join(',')
  emit('update:modelValue', result)
  if (result === '' || result.trim() === '') {
    // all deselected → treat as all
  }
}

function handleSelectAllVisible(checked: boolean) {
  const set = new Set(selectedSet.value)
  if (checked) {
    for (const m of filteredModels.value) set.add(m)
  } else {
    for (const m of filteredModels.value) set.delete(m)
  }
  emit('update:modelValue', Array.from(set).sort().join(','))
}

watch(() => props.modelValue, (val) => {
  if (val === '' || val.trim() === '') {
    // empty means "all models"
  }
})
</script>

<style scoped>
.model-multi-select {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.model-multi-select--disabled {
  opacity: 0.5;
  pointer-events: none;
}
.model-multi-select__all-hint {
  font-size: 12px;
  color: var(--n-text-color-3);
  margin-left: 4px;
}
.model-multi-select__body {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.model-multi-select__search {
  width: 100%;
}
.model-multi-select__list {
  max-height: 200px;
  overflow-y: auto;
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 4px 0;
}
.model-multi-select__item {
  margin: 0;
}
.model-multi-select__empty {
  color: var(--n-text-color-3);
  font-size: 13px;
  padding: 8px;
}
.model-multi-select__count {
  font-size: 12px;
  color: var(--n-text-color-3);
}
.slide-down-enter-active,
.slide-down-leave-active {
  transition: all 0.25s ease;
}
.slide-down-enter-from,
.slide-down-leave-to {
  opacity: 0;
  max-height: 0;
  overflow: hidden;
}
.slide-down-enter-to,
.slide-down-leave-from {
  opacity: 1;
  max-height: 400px;
}
</style>
