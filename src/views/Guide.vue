<template>
  <div class="guide-view">
    <div class="view-header">
      <h2 class="view-title">{{ t('guide') }}</h2>
    </div>

    <div class="guide-sections">
      <!-- 1. Quick Start -->
      <n-card size="small" class="section-card">
        <template #header>
          <div class="section-header">
            <span class="section-num section-num--1">1</span>
            <span class="section-title">{{ isZh ? '快速开始' : 'Quick Start' }}</span>
          </div>
        </template>
        <div class="quick-start-content">
          <div v-if="isAdmin" class="role-tip tip-admin">
            💡 {{ isZh ? '您是管理员，可管理渠道、令牌和用户设置。' : 'You are an admin. You can manage channels, tokens, and user settings.' }}
          </div>
          <div v-else class="role-tip tip-user">
            💡 {{ isZh ? '在"我的令牌"页面创建令牌以获取 API Key。' : 'Create a token on "My Tokens" page to get your API Key.' }}
          </div>

          <div v-if="visibleTokens.length > 0" class="token-list">
            <div class="token-list-label">{{ isZh ? '您的 API Key（前 3 个）' : 'Your API Keys (first 3)' }}</div>
            <div v-for="tk in visibleTokens" :key="tk.id" class="token-row">
              <code class="token-key">{{ maskKey(tk.key) }}</code>
              <n-button size="small" type="primary" secondary @click="copyText(tk.key)">
                <template #icon>
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                </template>
                {{ t('copy') }}
              </n-button>
            </div>
          </div>
          <div v-else class="no-token-hint">
            {{ isZh ? '暂无令牌，请先在"我的令牌"页面创建。' : 'No tokens yet. Please create one on "My Tokens" page first.' }}
          </div>
        </div>
      </n-card>

      <!-- 2. Environment Config -->
      <n-card size="small" class="section-card">
        <template #header>
          <div class="section-header">
            <span class="section-num section-num--2">2</span>
            <span class="section-title">{{ t('guide1Title') }}</span>
          </div>
        </template>
        <div class="code-block">
          <div class="code-header">
            <span>bash</span>
            <n-button size="small" quaternary circle @click="copyText(envConfigFull)">
              <template #icon>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
              </template>
            </n-button>
          </div>
          <pre class="code-content"><code>{{ showApiKey ? envConfigFull : envConfigMasked }}</code></pre>
        </div>
      </n-card>

      <!-- 3. Python SDK -->
      <n-card size="small" class="section-card">
        <template #header>
          <div class="section-header">
            <span class="section-num section-num--3">3</span>
            <span class="section-title">Python (OpenAI SDK)</span>
          </div>
        </template>
        <div class="code-block">
          <div class="code-header">
            <span>python</span>
            <n-button size="small" quaternary circle @click="copyText(pythonCodeFull)">
              <template #icon>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
              </template>
            </n-button>
          </div>
          <pre class="code-content"><code>{{ showApiKey ? pythonCodeFull : pythonCodeMasked }}</code></pre>
        </div>
      </n-card>

      <!-- 4. cURL -->
      <n-card size="small" class="section-card">
        <template #header>
          <div class="section-header">
            <span class="section-num section-num--4">4</span>
            <span class="section-title">cURL</span>
          </div>
        </template>
        <div class="code-block">
          <div class="code-header">
            <span>bash</span>
            <n-button size="small" quaternary circle @click="copyText(curlCodeFull)">
              <template #icon>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
              </template>
            </n-button>
          </div>
          <pre class="code-content"><code>{{ showApiKey ? curlCodeFull : curlCodeMasked }}</code></pre>
        </div>
      </n-card>

      <!-- 5. IDE / Third-party Tools -->
      <n-card size="small" class="section-card">
        <template #header>
          <div class="section-header">
            <span class="section-num section-num--5">5</span>
            <span class="section-title">{{ isZh ? 'IDE / 第三方工具' : 'IDE / Third-party Tools' }}</span>
          </div>
        </template>
        <div class="code-block">
          <div class="code-header">
            <span>config</span>
            <n-button size="small" quaternary circle @click="copyText(toolConfigFull)">
              <template #icon>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
              </template>
            </n-button>
          </div>
          <pre class="code-content"><code>{{ showApiKey ? toolConfigFull : toolConfigMasked }}</code></pre>
        </div>
        <div class="tool-badges">
          <span class="tool-badge">Cursor</span>
          <span class="tool-badge">Continue</span>
          <span class="tool-badge">Copilot</span>
          <span class="tool-badge">Cline</span>
          <span class="tool-badge">Aider</span>
        </div>
        <p class="hint-text">{{ isZh ? '在工具的设置中填入以上信息即可接入，兼容 OpenAI API 格式。' : 'Fill in the above info in the tool settings. Compatible with OpenAI API format.' }}</p>
      </n-card>

      <!-- 6. Chat Clients -->
      <n-card size="small" class="section-card">
        <template #header>
          <div class="section-header">
            <span class="section-num section-num--6">6</span>
            <span class="section-title">{{ isZh ? '聊天客户端' : 'Chat Clients' }}</span>
          </div>
        </template>
        <div class="chat-grid">
          <div class="chat-card">
            <div class="chat-card-title">NextChat</div>
            <div class="chat-card-sub">ChatGPT-Next-Web</div>
            <div class="code-block code-block-sm">
              <div class="code-header">
                <span>config</span>
                <n-button size="small" quaternary circle @click="copyText(nextchatFull)">
                  <template #icon><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></template>
                </n-button>
              </div>
              <pre class="code-content"><code>{{ showApiKey ? nextchatFull : nextchatMasked }}</code></pre>
            </div>
          </div>
          <div class="chat-card">
            <div class="chat-card-title">LobeChat</div>
            <div class="chat-card-sub">LobeHub</div>
            <div class="code-block code-block-sm">
              <div class="code-header">
                <span>config</span>
                <n-button size="small" quaternary circle @click="copyText(lobechatFull)">
                  <template #icon><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></template>
                </n-button>
              </div>
              <pre class="code-content"><code>{{ showApiKey ? lobechatFull : lobechatMasked }}</code></pre>
            </div>
          </div>
          <div class="chat-card">
            <div class="chat-card-title">ChatBox</div>
            <div class="chat-card-sub">AI Chat Client</div>
            <div class="code-block code-block-sm">
              <div class="code-header">
                <span>config</span>
                <n-button size="small" quaternary circle @click="copyText(chatboxFull)">
                  <template #icon><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></template>
                </n-button>
              </div>
              <pre class="code-content"><code>{{ showApiKey ? chatboxFull : chatboxMasked }}</code></pre>
            </div>
          </div>
          <div class="chat-card">
            <div class="chat-card-title">Open WebUI</div>
            <div class="chat-card-sub">Ollama WebUI</div>
            <div class="code-block code-block-sm">
              <div class="code-header">
                <span>config</span>
                <n-button size="small" quaternary circle @click="copyText(openwebuiFull)">
                  <template #icon><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg></template>
                </n-button>
              </div>
              <pre class="code-content"><code>{{ showApiKey ? openwebuiFull : openwebuiMasked }}</code></pre>
            </div>
          </div>
        </div>
      </n-card>

      <!-- 7. Authorized Models -->
      <n-card size="small" class="section-card">
        <template #header>
          <div class="section-header">
            <span class="section-num section-num--7">7</span>
            <span class="section-title">{{ t('authedModels') }}</span>
          </div>
        </template>
        <div v-if="models.length > 0" class="models-grid">
          <n-tag
            v-for="model in models"
            :key="model"
            class="model-tag"
            type="info"
            size="small"
            round
            @click="copyText(model)"
          >{{ model }}</n-tag>
        </div>
        <n-empty v-else :description="t('noAuthedModels')" style="padding: 16px 0" />
        <p class="hint-text">{{ isZh ? '点击模型标签复制模型名称。' : 'Click a model tag to copy its name.' }}</p>
      </n-card>

      <!-- 8. More API Endpoints -->
      <n-card size="small" class="section-card">
        <template #header>
          <div class="section-header">
            <span class="section-num section-num--8">8</span>
            <span class="section-title">{{ isZh ? '更多 API 端点' : 'More API Endpoints' }}</span>
          </div>
        </template>
        <div class="endpoints-list">
          <div class="endpoint-row"><span class="endpoint-method post">POST</span><code class="endpoint-path">/v1/embeddings</code><span class="endpoint-desc">{{ isZh ? '文本向量化' : 'Text embeddings' }}</span></div>
          <div class="endpoint-row"><span class="endpoint-method post">POST</span><code class="endpoint-path">/v1/images/generations</code><span class="endpoint-desc">{{ isZh ? '图片生成' : 'Image generation' }}</span></div>
          <div class="endpoint-row"><span class="endpoint-method post">POST</span><code class="endpoint-path">/v1/images/edits</code><span class="endpoint-desc">{{ isZh ? '图片编辑' : 'Image edit' }}</span></div>
          <div class="endpoint-row"><span class="endpoint-method post">POST</span><code class="endpoint-path">/v1/audio/speech</code><span class="endpoint-desc">{{ isZh ? 'TTS 语音合成' : 'Text-to-speech' }}</span></div>
          <div class="endpoint-row"><span class="endpoint-method post">POST</span><code class="endpoint-path">/v1/audio/transcriptions</code><span class="endpoint-desc">{{ isZh ? '语音转写' : 'Speech transcription' }}</span></div>
          <div class="endpoint-row"><span class="endpoint-method post">POST</span><code class="endpoint-path">/v1/moderations</code><span class="endpoint-desc">{{ isZh ? '内容审核' : 'Content moderation' }}</span></div>
          <div class="endpoint-row"><span class="endpoint-method get">GET</span><code class="endpoint-path">/v1/models</code><span class="endpoint-desc">{{ isZh ? '模型列表' : 'Model list' }}</span></div>
        </div>
        <p class="hint-text">{{ isZh ? '所有端点均支持计费，需上游 API 支持对应能力。' : 'All endpoints support billing. Requires upstream API support.' }}</p>
      </n-card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { NCard, NButton, NTag, NEmpty } from 'naive-ui'
import { useI18n } from '@/locales'
import { myApi, settingsApi } from '@/utils/api'
import { useAuthStore } from '@/stores/auth'
import { useAppStore } from '@/stores/app'

const { t, isZh } = useI18n() as any
const appStore = useAppStore()
const authStore = useAuthStore()

const tokens = ref<any[]>([])
const models = ref<string[]>([])
const selectedModel = ref('gpt-4')
const apiKey = ref('sk-your-api-key-here')
const showApiKey = ref(false)

const isAdmin = computed(() => authStore.isAdmin)
const origin = computed(() => window.location.origin)
const visibleTokens = computed(() => tokens.value.slice(0, 3))

function maskApiKey(key: string): string {
  if (!key || key.length <= 8) return 'sk-••••••••'
  return key.substring(0, 4) + '••••••••••••' + key.substring(key.length - 4)
}

function maskKey(key: string): string {
  if (!key || key.length <= 11) return key ? key.slice(0, 4) + '****' : ''
  return key.slice(0, 7) + '*'.repeat(Math.max(key.length - 11, 4)) + key.slice(-4)
}

const envConfigMasked = computed(() =>
  `# ${isZh.value ? '设置 API 地址' : 'Set API Base URL'}\nexport OPENAI_API_BASE=${origin.value}/v1\n\n# ${isZh.value ? '设置 API Key' : 'Set API Key'}\nexport OPENAI_API_KEY=${maskApiKey(apiKey.value)}`
)
const envConfigFull = computed(() =>
  `# ${isZh.value ? '设置 API 地址' : 'Set API Base URL'}\nexport OPENAI_API_BASE=${origin.value}/v1\n\n# ${isZh.value ? '设置 API Key' : 'Set API Key'}\nexport OPENAI_API_KEY=${apiKey.value}`
)
const pythonCodeMasked = computed(() =>
  `from openai import OpenAI\n\nclient = OpenAI(\n    api_key="${maskApiKey(apiKey.value)}",\n    base_url="${origin.value}/v1"\n)\n\nresponse = client.chat.completions.create(\n    model="${selectedModel.value}",\n    messages=[\n        {"role": "user", "content": "Hello!"}\n    ]\n)\n\nprint(response.choices[0].message.content)`
)
const pythonCodeFull = computed(() =>
  `from openai import OpenAI\n\nclient = OpenAI(\n    api_key="${apiKey.value}",\n    base_url="${origin.value}/v1"\n)\n\nresponse = client.chat.completions.create(\n    model="${selectedModel.value}",\n    messages=[\n        {"role": "user", "content": "Hello!"}\n    ]\n)\n\nprint(response.choices[0].message.content)`
)
const curlCodeMasked = computed(() =>
  `curl ${origin.value}/v1/chat/completions \\\\\n  -H "Content-Type: application/json" \\\\\n  -H "Authorization: Bearer ${maskApiKey(apiKey.value)}" \\\\\n  -d '{\n    "model": "${selectedModel.value}",\n    "messages": [\n      {"role": "user", "content": "Hello!"}\n    ]\n  }'`
)
const curlCodeFull = computed(() =>
  `curl ${origin.value}/v1/chat/completions \\\\\n  -H "Content-Type: application/json" \\\\\n  -H "Authorization: Bearer ${apiKey.value}" \\\\\n  -d '{\n    "model": "${selectedModel.value}",\n    "messages": [\n      {"role": "user", "content": "Hello!"}\n    ]\n  }'`
)
const toolConfigMasked = computed(() =>
  `API Base URL: ${origin.value}/v1\nAPI Key:      ${maskApiKey(apiKey.value)}\nModel:        ${selectedModel.value}`
)
const toolConfigFull = computed(() =>
  `API Base URL: ${origin.value}/v1\nAPI Key:      ${apiKey.value}\nModel:        ${selectedModel.value}`
)
const nextchatMasked = computed(() =>
  `${isZh.value ? '设置 → 自定义接口' : 'Settings → Custom Endpoint'}\n${isZh.value ? '接口地址' : 'Endpoint'}:  ${origin.value}\nAPI Key:       ${maskApiKey(apiKey.value)}`
)
const nextchatFull = computed(() =>
  `${isZh.value ? '设置 → 自定义接口' : 'Settings → Custom Endpoint'}\n${isZh.value ? '接口地址' : 'Endpoint'}:  ${origin.value}\nAPI Key:       ${apiKey.value}`
)
const lobechatMasked = computed(() =>
  `${isZh.value ? '语言模型 → OpenAI' : 'Language Model → OpenAI'}\nEndpoint:  ${origin.value}/v1\nAPI Key:   ${maskApiKey(apiKey.value)}`
)
const lobechatFull = computed(() =>
  `${isZh.value ? '语言模型 → OpenAI' : 'Language Model → OpenAI'}\nEndpoint:  ${origin.value}/v1\nAPI Key:   ${apiKey.value}`
)
const chatboxMasked = computed(() =>
  `${isZh.value ? '设置 → OpenAI API' : 'Settings → OpenAI API'}\nAPI Host:  ${origin.value}\nAPI Key:   ${maskApiKey(apiKey.value)}\nModel:     ${selectedModel.value}`
)
const chatboxFull = computed(() =>
  `${isZh.value ? '设置 → OpenAI API' : 'Settings → OpenAI API'}\nAPI Host:  ${origin.value}\nAPI Key:   ${apiKey.value}\nModel:     ${selectedModel.value}`
)
const openwebuiMasked = computed(() =>
  `${isZh.value ? '设置 → 连接' : 'Settings → Connections'}\nOpenAI API URL:  ${origin.value}/v1\nAPI Key:         ${maskApiKey(apiKey.value)}`
)
const openwebuiFull = computed(() =>
  `${isZh.value ? '设置 → 连接' : 'Settings → Connections'}\nOpenAI API URL:  ${origin.value}/v1\nAPI Key:         ${apiKey.value}`
)

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    appStore.toastSuccess(t('copied'))
  } catch {
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
      appStore.toastSuccess(t('copied'))
    } catch {
      appStore.toastError(t('copyFailed'))
    }
  }
}

onMounted(async () => {
  try {
    const res = await myApi.tokens()
    const data = (res as any)?.data || res
    if (data && data.length > 0) {
      tokens.value = Array.isArray(data) ? data : (data.items || [])
      apiKey.value = tokens.value[0]?.key || 'sk-your-api-key-here'
    }
  } catch { /* ignore */ }
  try {
    const res = await myApi.models()
    if (res && (res as any).data) {
      models.value = (res as any).data
      if (models.value.length > 0) selectedModel.value = models.value[0]
    }
  } catch { /* ignore */ }
  if (models.value.length === 0) {
    try {
      const res = await settingsApi.public()
      if (res && (res as any).data && (res as any).data.all_models && (res as any).data.all_models.length > 0) {
        models.value = (res as any).data.all_models
        selectedModel.value = models.value[0]
      }
    } catch { /* ignore */ }
  }
})
</script>

<style scoped>
.guide-view { width: 100%; min-width: 0; }
.view-header { margin-bottom: 20px; }
.view-title { font-size: 22px; font-weight: 700; color: var(--n-text-color); margin: 0; }
.guide-sections { display: flex; flex-direction: column; gap: 16px; }
.section-card { border-radius: 10px; }
.section-header { display: flex; align-items: center; gap: 8px; }
.section-num { width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 14px; font-weight: 700; color: #fff; flex-shrink: 0; }
.section-num--1 { background: #6366f1; }
.section-num--2 { background: #3b82f6; }
.section-num--3 { background: #10b981; }
.section-num--4 { background: #f59e0b; }
.section-num--5 { background: #8b5cf6; }
.section-num--6 { background: #ec4899; }
.section-num--7 { background: #14b8a6; }
.section-num--8 { background: #f43f5e; }
.section-title { font-size: 16px; font-weight: 600; }
.quick-start-content { display: flex; flex-direction: column; gap: 12px; }
.role-tip { padding: 10px 14px; border-radius: 8px; font-size: 14px; }
.tip-admin { background: rgba(99, 102, 241, 0.1); color: #6366f1; border: 1px solid rgba(99, 102, 241, 0.2); }
.tip-user { background: rgba(16, 185, 129, 0.1); color: #10b981; border: 1px solid rgba(16, 185, 129, 0.2); }
.token-list { margin-top: 8px; }
.token-list-label { font-size: 13px; color: var(--n-text-color-3); margin-bottom: 8px; }
.token-row { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
.token-key { font-family: monospace; font-size: 13px; background: var(--n-color-embedded); padding: 4px 8px; border-radius: 4px; }
.no-token-hint { font-size: 14px; color: var(--n-text-color-3); }
.code-block { background: var(--n-color-embedded); border-radius: 8px; overflow: hidden; }
.code-block-sm { font-size: 12px; }
.code-header { display: flex; justify-content: space-between; align-items: center; padding: 6px 12px; background: var(--n-color-embedded-hover, rgba(255,255,255,0.04)); border-bottom: 1px solid var(--n-border-color); font-size: 12px; color: var(--n-text-color-3); }
.code-content { margin: 0; padding: 12px 16px; overflow-x: auto; font-family: monospace; font-size: 13px; line-height: 1.6; white-space: pre; }
.tool-badges { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
.tool-badge { display: inline-block; padding: 4px 12px; border-radius: 16px; font-size: 12px; background: var(--n-color-embedded); border: 1px solid var(--n-border-color); }
.hint-text { font-size: 13px; color: var(--n-text-color-3); margin-top: 12px; }
.chat-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 12px; }
.chat-card { padding: 12px; border-radius: 8px; background: var(--n-color-embedded); }
.chat-card-title { font-weight: 600; font-size: 15px; }
.chat-card-sub { font-size: 12px; color: var(--n-text-color-3); margin-bottom: 8px; }
.models-grid { display: flex; flex-wrap: wrap; gap: 6px; }
.model-tag { cursor: pointer; transition: transform 0.15s; }
.model-tag:hover { transform: scale(1.05); }
.endpoints-list { display: flex; flex-direction: column; gap: 8px; }
.endpoint-row { display: flex; align-items: center; gap: 10px; font-size: 14px; }
.endpoint-method { font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 4px; }
.endpoint-method.post { background: rgba(16, 185, 129, 0.15); color: #10b981; }
.endpoint-method.get { background: rgba(59, 130, 246, 0.15); color: #3b82f6; }
.endpoint-path { font-family: monospace; font-size: 13px; background: var(--n-color-embedded); padding: 2px 6px; border-radius: 3px; }
.endpoint-desc { color: var(--n-text-color-3); font-size: 13px; }
</style>
