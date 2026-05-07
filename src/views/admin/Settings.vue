<template>
  <div class="settings-view">
    <n-spin :show="loading">
      <div v-if="!loading">
        <div class="view-header">
          <h2 class="view-title">⚙️ {{ t('sysSettings') }}</h2>
          <n-button type="primary" :loading="saving" @click="saveSettings"> 💾 {{ saving ? t('saving') : t('save') }}</n-button>
        </div>

        <div class="sections-wrapper">
          <!-- Security -->
          <n-card size="small" class="section-card">
            <template #header>
              <div class="section-header section-header--indigo">
                <span class="section-icon">🔒</span>
                <span class="section-title">{{ t('secSettings') }}</span>
              </div>
            </template>
            <n-form label-placement="left" label-width="180" size="small">
              <n-form-item :label="t('jwtExpire')">
                <n-input-number v-model:value="form.jwt_expire_hours" :min="1" :max="720" style="width: 160px" />
                <span class="field-hint">h</span>
              </n-form-item>
              <n-form-item :label="t('corsOrigins')">
                <n-input v-model:value="form.cors_origins" placeholder="*" style="width: 400px" />
              </n-form-item>
              <n-form-item :label="t('minPwdLen')">
                <n-input-number v-model:value="form.min_password_length" :min="4" :max="128" style="width: 160px" />
              </n-form-item>
            </n-form>
          </n-card>

          <!-- Proxy -->
          <n-card size="small" class="section-card">
            <template #header>
              <div class="section-header section-header--blue">
                <span class="section-icon">🌐</span>
                <span class="section-title">{{ t('proxySettings') }}</span>
              </div>
            </template>
            <n-form label-placement="left" label-width="180" size="small">
              <n-form-item :label="t('proxyTimeout')">
                <n-input-number v-model:value="form.proxy_timeout" :min="1" :max="600" style="width: 160px" />
                <span class="field-hint">s</span>
              </n-form-item>
              <n-form-item :label="t('proxyMaxConn')">
                <n-input-number v-model:value="form.proxy_max_connections" :min="1" style="width: 160px" />
              </n-form-item>
              <n-form-item :label="t('proxyMaxKeepalive')">
                <n-input-number v-model:value="form.proxy_max_keepalive" :min="0" style="width: 160px" />
              </n-form-item>
              <n-form-item :label="t('proxyKeepaliveExp')">
                <n-input-number v-model:value="form.proxy_keepalive_expiry" :min="1" style="width: 160px" />
                <span class="field-hint">s</span>
              </n-form-item>
              <n-form-item :label="t('proxyRetry')">
                <n-input-number v-model:value="form.proxy_retry_count" :min="0" :max="10" style="width: 160px" />
              </n-form-item>
              <n-form-item :label="t('proxyMaxFails')">
                <n-input-number v-model:value="form.proxy_max_fails" :min="0" style="width: 160px" />
                <span class="field-hint">{{ t('proxyMaxFailsHint') }}</span>
              </n-form-item>
              <n-form-item :label="t('proxyFailTimeout')">
                <n-input-number v-model:value="form.proxy_fail_timeout" :min="1" style="width: 160px" />
                <span class="field-hint">s</span>
              </n-form-item>
            </n-form>
          </n-card>

          <!-- Cache -->
          <n-card size="small" class="section-card">
            <template #header>
              <div class="section-header section-header--amber">
                <span class="section-icon">⚡</span>
                <span class="section-title">{{ t('cacheSettings') }}</span>
              </div>
            </template>
            <n-form label-placement="left" label-width="180" size="small">
              <n-form-item :label="t('cacheEnabled')">
                <n-switch v-model:value="form.cache_enabled">
                  <template #checked>{{ t('open') }}</template>
                  <template #unchecked>{{ t('closed') }}</template>
                </n-switch>
              </n-form-item>
              <n-form-item :label="t('cacheTTL')">
                <n-input-number v-model:value="form.cache_ttl" :min="1" style="width: 160px" />
                <span class="field-hint">s</span>
              </n-form-item>
              <n-form-item :label="t('cacheMaxEntries')">
                <n-input-number v-model:value="form.cache_max_entries" :min="100" style="width: 160px" />
              </n-form-item>
            </n-form>
          </n-card>

          <!-- Rate Limit -->
          <n-card size="small" class="section-card">
            <template #header>
              <div class="section-header section-header--rose">
                <span class="section-icon">🚦</span>
                <span class="section-title">{{ t('rateLimitSettings') }}</span>
              </div>
            </template>
            <n-form label-placement="left" label-width="180" size="small">
              <n-form-item :label="t('rateLimitEnabled')">
                <n-switch v-model:value="form.rate_limit_enabled">
                  <template #checked>{{ t('open') }}</template>
                  <template #unchecked>{{ t('closed') }}</template>
                </n-switch>
              </n-form-item>
              <n-form-item :label="t('rateLimitRpm')">
                <n-input-number v-model:value="form.rate_limit_rpm" :min="1" style="width: 160px" />
              </n-form-item>
              <n-form-item :label="t('rateLimitTpm')">
                <n-input-number v-model:value="form.rate_limit_tpm" :min="0" style="width: 160px" />
              </n-form-item>
              <n-form-item :label="t('rateLimitIpRpm')">
                <n-input-number v-model:value="form.rate_limit_ip_rpm" :min="1" style="width: 160px" />
              </n-form-item>
              <n-form-item :label="t('rateLimitIpTpm')">
                <n-input-number v-model:value="form.rate_limit_ip_tpm" :min="0" style="width: 160px" />
              </n-form-item>
            </n-form>
          </n-card>

          <!-- Log -->
          <n-card size="small" class="section-card">
            <template #header>
              <div class="section-header section-header--emerald">
                <span class="section-icon">📋</span>
                <span class="section-title">{{ t('logSettings') }}</span>
              </div>
            </template>
            <n-form label-placement="left" label-width="200" size="small">
              <n-form-item :label="t('logBatchSize')">
                <n-input-number v-model:value="form.log_batch_size" :min="1" style="width: 160px" />
              </n-form-item>
              <n-form-item :label="t('logBatchInterval')">
                <n-input-number v-model:value="form.log_batch_interval" :min="1" style="width: 160px" />
                <span class="field-hint">s</span>
              </n-form-item>
              <n-form-item :label="t('logRetention')">
                <n-input-number v-model:value="form.log_retention_days" :min="1" style="width: 160px" />
                <span class="field-hint">days</span>
              </n-form-item>
              <n-divider style="margin: 8px 0" />
              <n-form-item :label="t('logCleanupInterval')">
                <n-input-number v-model:value="form.log_cleanup_interval_hours" :min="1" style="width: 160px" />
                <span class="field-hint">h</span>
              </n-form-item>
              <n-form-item :label="t('logCleanupBatch')">
                <n-input-number v-model:value="form.log_cleanup_batch_size" :min="100" style="width: 160px" />
              </n-form-item>
              <n-form-item :label="t('errorLogMax')">
                <n-input-number v-model:value="form.error_log_max_entries" :min="100" style="width: 160px" />
              </n-form-item>
              <n-form-item :label="t('errorLogMaxDays')">
                <n-input-number v-model:value="form.error_log_max_days" :min="1" style="width: 160px" />
                <span class="field-hint">days</span>
              </n-form-item>
            </n-form>
          </n-card>

          <!-- Registration -->
          <n-card size="small" class="section-card">
            <template #header>
              <div class="section-header section-header--violet">
                <span class="section-icon">👤</span>
                <span class="section-title">{{ t('regSettings') }}</span>
              </div>
            </template>
            <n-form label-placement="left" label-width="200" size="small">
              <n-form-item :label="t('allowRegister')">
                <n-switch v-model:value="form.allow_register">
                  <template #checked>{{ t('open') }}</template>
                  <template #unchecked>{{ t('closed') }}</template>
                </n-switch>
              </n-form-item>
              <n-form-item :label="t('defMaxTokens')">
                <n-input-number v-model:value="form.default_max_tokens" :min="0" style="width: 160px" />
              </n-form-item>
              <n-form-item :label="t('defTokenQuota')">
                <n-input-number v-model:value="form.default_token_quota" :min="-1" style="width: 160px" />
                <span class="field-hint">-1 = ∞</span>
              </n-form-item>
              <n-form-item :label="t('defGroup')">
                <n-select v-model:value="form.default_group" :options="groupOptions" placeholder="--" clearable style="width: 240px" />
              </n-form-item>
            </n-form>
          </n-card>

          <!-- Heartbeat -->
          <n-card size="small" class="section-card">
            <template #header>
              <div class="section-header section-header--pink">
                <span class="section-icon">💓</span>
                <span class="section-title">{{ t('heartSettings') }}</span>
              </div>
            </template>
            <n-form label-placement="left" label-width="200" size="small">
              <n-form-item :label="t('heartEnabled')">
                <n-switch v-model:value="form.heartbeat_enabled">
                  <template #checked>{{ t('open') }}</template>
                  <template #unchecked>{{ t('closed') }}</template>
                </n-switch>
              </n-form-item>
              <n-form-item :label="t('heartInterval')">
                <n-input-number v-model:value="form.heartbeat_interval" :min="10" style="width: 160px" />
                <span class="field-hint">s</span>
              </n-form-item>
              <n-form-item :label="t('heartTimeout')">
                <n-input-number v-model:value="form.heartbeat_timeout" :min="1" style="width: 160px" />
                <span class="field-hint">s</span>
              </n-form-item>
            </n-form>
            <div class="section-tip">
              渠道开启"自动禁用"后，请求失败5次或心跳检测失败5次将自动禁用该渠道；心跳检测成功时自动恢复。
            </div>
          </n-card>

          <!-- Read-only -->
          <n-card size="small" class="section-card section-card--readonly">
            <template #header>
              <div class="section-header section-header--gray">
                <span class="section-icon">🔒</span>
                <span class="section-title">{{ t('readonlySettings') }}</span>
                <n-tag type="warning" size="small" round style="margin-left: 8px">{{ t('readonlyCfg') }}</n-tag>
              </div>
            </template>
            <n-form label-placement="left" label-width="180" size="small">
              <n-form-item :label="t('serverHost')">
                <n-input :value="String(form.server_host || '')" readonly style="width: 240px" />
              </n-form-item>
              <n-form-item :label="t('serverPort')">
                <n-input-number :value="form.server_port" readonly style="width: 160px" />
              </n-form-item>
              <n-form-item :label="t('timezoneOffset')">
                <n-input-number v-model:value="form.timezone_offset" style="width: 160px" />
              </n-form-item>
              <n-form-item :label="t('dbPool')">
                <n-input-number :value="form.db_pool_size" readonly style="width: 160px" />
              </n-form-item>
              <n-form-item :label="t('dbOverflow')">
                <n-input-number :value="form.db_max_overflow" readonly style="width: 160px" />
              </n-form-item>
            </n-form>
          </n-card>
        </div>

        <div class="save-footer">
          <n-button type="primary" size="large" :loading="saving" @click="saveSettings"> 💾 {{ saving ? t('saving') : t('save') }}</n-button>
        </div>
      </div>
    </n-spin>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import {
  NSpin, NButton, NCard, NForm, NFormItem, NInput, NInputNumber,
  NSwitch, NSelect, NDivider, NTag
} from 'naive-ui'
import { useI18n } from '@/locales'
import { settingsApi, groupApi } from '@/utils/api'
import { useAppStore } from '@/stores/app'

const { t } = useI18n()
const appStore = useAppStore()

const loading = ref(true)
const saving = ref(false)
const groups = ref<any[]>([])

const form = reactive({
  allow_register: false,
  default_max_tokens: 3,
  default_token_quota: -1,
  default_group: '',
  jwt_expire_hours: 24,
  cors_origins: '*',
  min_password_length: 8,
  proxy_timeout: 120,
  proxy_max_connections: 1000,
  proxy_max_keepalive: 100,
  proxy_keepalive_expiry: 30,
  proxy_retry_count: 1,
  proxy_max_fails: 5,
  proxy_fail_timeout: 30,
  cache_enabled: true,
  cache_ttl: 30,
  cache_max_entries: 10000,
  rate_limit_enabled: true,
  rate_limit_rpm: 60,
  rate_limit_tpm: 1000000,
  rate_limit_ip_rpm: 120,
  rate_limit_ip_tpm: 2000000,
  log_batch_size: 50,
  log_batch_interval: 5,
  log_retention_days: 90,
  log_cleanup_interval_hours: 6,
  log_cleanup_batch_size: 10000,
  error_log_max_entries: 10000,
  error_log_max_days: 90,
  server_host: '',
  server_port: 65000,
  timezone_offset: 8,
  database_url: '',
  db_pool_size: 20,
  db_max_overflow: 10,
  heartbeat_enabled: true,
  heartbeat_interval: 60,
  heartbeat_timeout: 10,
})

const groupOptions = computed(() => (groups.value || []).map((g: any) => ({ label: g.name, value: g.name })))

async function loadSettings() {
  loading.value = true
  try {
    const res = await settingsApi.get()
    if (res && (res as any).data) {
      Object.assign(form, (res as any).data)
      if ((res as any).data.groups) groups.value = (res as any).data.groups
    } else if (res) {
      Object.assign(form, res)
    }
  } catch {
    appStore.toastError('Failed to load settings')
  } finally {
    loading.value = false
  }
}

async function saveSettings() {
  saving.value = true
  try {
    const { groups: _g, all_models: _m, server_host: _sh, server_port: _sp, database_url: _du, db_pool_size: _dp, db_max_overflow: _dm, ...data } = form as any
    const res = await settingsApi.update(data)
    if (res?.success) {
      appStore.toastSuccess(t('saved'))
    } else {
      appStore.toastError((res as any)?.detail || 'Save failed')
    }
  } catch {
    appStore.toastError('Save failed')
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  loadSettings()
  groupApi.list().then((res: any) => {
    groups.value = res?.data || res || []
  }).catch(() => {})
})
</script>

<style scoped>
.settings-view { width: 100%; min-width: 0; }
.view-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.view-title { font-size: 22px; font-weight: 700; color: var(--n-text-color); margin: 0; }
.sections-wrapper { display: flex; flex-direction: column; gap: 16px; }
.section-card { border-radius: 10px; }
.section-card--readonly { opacity: 0.85; }
.section-header { display: flex; align-items: center; gap: 8px; }
.section-icon { font-size: 18px; }
.section-title { font-size: 16px; font-weight: 600; }
.section-header--indigo { color: #6366f1; }
.section-header--blue { color: #3b82f6; }
.section-header--amber { color: #f59e0b; }
.section-header--rose { color: #f43f5e; }
.section-header--emerald { color: #10b981; }
.section-header--violet { color: #8b5cf6; }
.section-header--pink { color: #ec4899; }
.section-header--gray { color: #6b7280; }
.field-hint { font-size: 12px; color: var(--n-text-color-3); margin-left: 8px; }
.section-tip { font-size: 13px; color: var(--n-text-color-3); margin-top: 12px; padding: 8px 12px; background: var(--n-color-embedded); border-radius: 6px; }
.save-footer { display: flex; justify-content: center; margin-top: 24px; padding-bottom: 24px; }
</style>
