<template>
  <n-modal
    :show="show"
    preset="card"
    :title="t('mrlEditorTitle')"
    :style="{ maxWidth: '600px', width: '90vw' }"
    :mask-closable="false"
    class="mrl-editor-modal"
    @update:show="$emit('update:show', $event)"
  >
    <div class="mrl-editor__rules">
      <div
        v-for="(rule, index) in rules"
        :key="index"
        class="mrl-editor__rule-row"
      >
        <div class="mrl-editor__model-select">
          <n-select
            v-model:value="rule.model"
            :options="availableOptions"
            :placeholder="t('selectModel')"
            size="small"
            filterable
            :disabled="rule._locked"
          />
        </div>
        <div class="mrl-editor__field">
          <div class="mrl-editor__field-label">{{ t('blocked') }}</div>
          <n-switch v-model:value="rule.blocked" size="small" />
        </div>
        <div class="mrl-editor__field" :style="{ opacity: rule.blocked ? 0.4 : 1 }">
          <div class="mrl-editor__field-label">RPM</div>
          <n-input-number
            v-model:value="rule.rpm"
            :min="-1"
            size="small"
            placeholder="0"
            :style="{ width: '80px' }"
            :disabled="rule.blocked"
          />
        </div>
        <div class="mrl-editor__field" :style="{ opacity: rule.blocked ? 0.4 : 1 }">
          <div class="mrl-editor__field-label">TPM</div>
          <n-input-number
            v-model:value="rule.tpm"
            :min="-1"
            size="small"
            placeholder="0"
            :style="{ width: '90px' }"
            :disabled="rule.blocked"
          />
        </div>
        <n-button
          size="tiny"
          quaternary
          type="error"
          @click="rules.splice(index, 1)"
        >
          ✕
        </n-button>
      </div>

      <n-button
        size="small"
        dashed
        block
        @click="rules.push({ model: '*', rpm: 0, tpm: 0, blocked: false, _locked: false })"
      >
        + {{ t('addRule') }}
      </n-button>

      <div class="mrl-editor__tip">{{ t('mrlTip') }}</div>
    </div>

    <template #action>
      <n-space justify="end">
        <n-button @click="$emit('update:show', false)">{{ t('cancel') }}</n-button>
        <n-button type="primary" @click="handleSave">{{ t('save') }}</n-button>
      </n-space>
    </template>
  </n-modal>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import {
  NModal,
  NSelect,
  NSwitch,
  NInputNumber,
  NButton,
  NSpace
} from 'naive-ui'
import { useI18n } from '@/locales'

interface RateLimitRule {
  model: string
  rpm: number
  tpm: number
  blocked: boolean
  _locked: boolean
}

interface RateLimitEntry {
  rpm?: number
  tpm?: number
  blocked?: boolean
}

const props = withDefaults(defineProps<{
  show: boolean
  rateLimits?: Record<string, RateLimitEntry>
  poolModels?: string[]
}>(), {
  rateLimits: () => ({}),
  poolModels: () => []
})

const emit = defineEmits<{
  (e: 'update:show', val: boolean): void
  (e: 'save', data: Record<string, { rpm: number; tpm: number; blocked?: boolean }>): void
}>()

const { t } = useI18n()
const rules = ref<RateLimitRule[]>([])

const availableOptions = computed(() => {
  const usedModels = new Set(
    rules.value
      .filter(r => !r._locked)
      .map(r => r.model)
  )
  const options: { label: string; value: string }[] = [
    { label: t('mrlWildcard'), value: '*' }
  ]
  for (const model of props.poolModels) {
    if (!usedModels.has(model)) {
      options.push({ label: model, value: model })
    }
  }
  return options
})

watch(
  () => props.show,
  (val) => {
    if (val) {
      const entries: RateLimitRule[] = []
      for (const [model, config] of Object.entries(props.rateLimits)) {
        const isKnown = props.poolModels.includes(model) || model === '*'
        entries.push({
          model,
          rpm: config.rpm ?? 0,
          tpm: config.tpm ?? 0,
          blocked: config.blocked ?? false,
          _locked: !isKnown
        })
      }
      if (entries.length === 0) {
        entries.push({ model: '*', rpm: 0, tpm: 0, blocked: false, _locked: false })
      }
      entries.sort((a, b) => {
        if (a.model === '*') return -1
        if (b.model === '*') return 1
        return a.model.localeCompare(b.model)
      })
      rules.value = entries
    }
  }
)

function handleSave() {
  const data: Record<string, { rpm: number; tpm: number; blocked?: boolean }> = {}
  for (const rule of rules.value) {
    if (rule.model) {
      const entry: { rpm: number; tpm: number; blocked?: boolean } = {
        rpm: rule.blocked ? 0 : rule.rpm,
        tpm: rule.blocked ? 0 : rule.tpm
      }
      if (rule.blocked) {
        entry.blocked = true
      }
      data[rule.model] = entry
    }
  }
  emit('save', data)
  emit('update:show', false)
}
</script>

<style scoped>
.mrl-editor__rules {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.mrl-editor__rule-row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.mrl-editor__model-select {
  min-width: 160px;
  flex: 1;
}
.mrl-editor__field {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
}
.mrl-editor__field-label {
  font-size: 11px;
  color: var(--n-text-color-3);
  line-height: 1;
}
.mrl-editor__tip {
  font-size: 12px;
  color: var(--n-text-color-3);
  margin-top: 4px;
  line-height: 1.5;
}
</style>
