<template>
  <div class="auth-page" :class="{ dark: appStore.isDark }" @keydown.enter="handleRegister">
    <div class="auth-bg">
      <div class="gradient-layer" />
      <div class="particles-layer">
        <span
          v-for="p in particles"
          :key="p.id"
          class="particle"
          :style="{
            left: p.x + '%', top: p.y + '%',
            width: p.size + 'px', height: p.size + 'px',
            animationDuration: p.duration + 's', animationDelay: p.delay + 's',
          }"
        />
      </div>
    </div>
    <div class="auth-card animate-scale-in">
      <div class="auth-header">
        <div class="auth-logo">
          <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" class="logo-svg">
            <rect x="4" y="4" width="40" height="40" rx="10" fill="url(#logoGrad2)" />
            <path d="M16 24L22 30L34 18" stroke="#fff" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />
            <defs>
              <linearGradient id="logoGrad2" x1="4" y1="4" x2="44" y2="44">
                <stop stop-color="#8b5cf6" />
                <stop offset="1" stop-color="#6366f1" />
              </linearGradient>
            </defs>
          </svg>
        </div>
        <h1 class="auth-title">Zapi</h1>
        <p class="auth-subtitle">{{ t('register') }}</p>
      </div>
      <div class="auth-form">
        <div v-if="!allowRegister" class="reg-closed-warning animate-slide-in-up">
          {{ t('regClosed') }}
        </div>
        <div class="form-field stagger-1 animate-slide-in-up">
          <label class="field-label">{{ t('username') }}</label>
          <n-input
            v-model:value="username"
            :placeholder="t('username')"
            size="large"
            :input-props="{ autocomplete: 'username' }"
            @keydown.enter="handleRegister"
          >
            <template #prefix>
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
            </template>
          </n-input>
        </div>
        <div class="form-field stagger-2 animate-slide-in-up">
          <label class="field-label">{{ t('password') }}</label>
          <n-input
            v-model:value="password"
            :type="showPwd ? 'text' : 'password'"
            :placeholder="t('password')"
            size="large"
            :input-props="{ autocomplete: 'new-password' }"
            @keydown.enter="handleRegister"
          >
            <template #prefix>
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
            </template>
            <template #suffix>
              <span class="toggle-pwd" @click="showPwd = !showPwd" :title="showPwd ? t('clickHide') : t('clickShow')">
                <svg v-if="showPwd" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" x2="23" y1="1" y2="23"/></svg>
                <svg v-else xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              </span>
            </template>
          </n-input>
        </div>
        <div class="form-field stagger-3 animate-slide-in-up">
          <label class="field-label">{{ t('confirmPwd') }}</label>
          <n-input
            v-model:value="confirmPassword"
            :type="showPwd2 ? 'text' : 'password'"
            :placeholder="t('confirmPwd')"
            size="large"
            :status="passwordMismatch ? 'error' : undefined"
            :input-props="{ autocomplete: 'new-password' }"
            @keydown.enter="handleRegister"
          >
            <template #prefix>
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
            </template>
            <template #suffix>
              <span class="toggle-pwd" @click="showPwd2 = !showPwd2" :title="showPwd2 ? t('clickHide') : t('clickShow')">
                <svg v-if="showPwd2" xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><line x1="1" x2="23" y1="1" y2="23"/></svg>
                <svg v-else xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
              </span>
            </template>
          </n-input>
          <span v-if="passwordMismatch" class="field-error">{{ t('confirmPwd') }} mismatch</span>
        </div>
        <div class="form-field stagger-4 animate-slide-in-up">
          <label class="field-label">{{ t('captchaCode') }}</label>
          <div class="captcha-row">
            <n-input
              v-model:value="captchaCode"
              :placeholder="t('captchaCode')"
              size="large"
              class="captcha-input"
              @keydown.enter="handleRegister"
            />
            <div class="captcha-img-wrap" :title="t('clickRefresh')" @click="fetchCaptcha">
              <n-spin v-if="captchaLoading" size="small" />
              <img v-else-if="captchaImg" :src="captchaImg" alt="captcha" class="captcha-img" />
              <div v-else class="captcha-placeholder">?</div>
            </div>
          </div>
        </div>
        <div class="form-field stagger-5 animate-slide-in-up">
          <n-button type="primary" size="large" block :loading="loading" :disabled="loading || !allowRegister" class="auth-btn" @click="handleRegister">
            {{ t('register') }}
          </n-button>
        </div>
        <div class="auth-link stagger-6 animate-slide-in-up">
          <router-link to="/login">{{ t('goLogin') }}</router-link>
        </div>
      </div>
      <div class="auth-footer stagger-7 animate-slide-in-up">
        <span class="lang-toggle" @click="toggleLocale">{{ currentLocale === 'zh' ? '中文' : 'EN' }} / {{ currentLocale === 'zh' ? 'EN' : '中文' }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { NInput, NButton, NSpin } from 'naive-ui'
import { useAuthStore } from '@/stores/auth'
import { useAppStore } from '@/stores/app'
import { useI18n } from '@/locales'
import { authApi, settingsApi } from '@/utils/api'

const router = useRouter()
const authStore = useAuthStore()
const appStore = useAppStore()
const { t, toggleLocale, currentLocale } = useI18n()

const allowRegister = ref(true)
const username = ref('')
const password = ref('')
const confirmPassword = ref('')
const captchaCode = ref('')
const showPwd = ref(false)
const showPwd2 = ref(false)
const loading = ref(false)
const captchaLoading = ref(false)
const captchaImg = ref('')
const captchaId = ref('')

const passwordMismatch = computed(() => confirmPassword.value ? password.value !== confirmPassword.value : false)

interface Particle { id: number; x: number; y: number; size: number; duration: number; delay: number }
const particles = ref<Particle[]>([])

function generateParticles() {
  const arr: Particle[] = []
  for (let i = 0; i < 20; i++) {
    arr.push({ id: i, x: Math.random() * 100, y: Math.random() * 100, size: Math.random() * 6 + 2, duration: Math.random() * 20 + 15, delay: Math.random() * -20 })
  }
  particles.value = arr
}

async function fetchCaptcha() {
  captchaLoading.value = true
  try {
    const res = await authApi.captcha()
    if (res.success && res.data) {
      if (captchaImg.value && captchaImg.value.startsWith('blob:')) URL.revokeObjectURL(captchaImg.value)
      captchaImg.value = (res.data as any).blobUrl || (res.data as any).captcha_image || ''
      captchaId.value = (res.data as any).captcha_id || ''
      captchaCode.value = ''
    }
  } catch { /* ignore */ } finally { captchaLoading.value = false }
}

async function handleRegister() {
  if (!username.value.trim()) { appStore.toastError(t('username') + ' required'); return }
  if (!password.value) { appStore.toastError(t('password') + ' required'); return }
  if (passwordMismatch.value) { appStore.toastError(t('confirmPwd') + ' mismatch'); return }
  if (!captchaCode.value.trim()) { appStore.toastError(t('captchaCode') + ' required'); return }
  loading.value = true
  try {
    const ok = await authStore.register({
      username: username.value.trim(),
      password: password.value,
      captcha_id: captchaId.value,
      captcha_code: captchaCode.value.trim(),
    } as any)
    if (ok !== false) {
      appStore.toastSuccess(t('register') + ' ✓')
      if (authStore.isLoggedIn) {
        await router.push('/dashboard')
      } else {
        await router.push('/login')
      }
    } else {
      appStore.toastError(authStore.error || t('register') + ' failed')
      await fetchCaptcha()
    }
  } catch {
    appStore.toastError('Network error')
    await fetchCaptcha()
  } finally { loading.value = false }
}

onMounted(() => {
  generateParticles()
  fetchCaptcha()
  settingsApi.public().then(res => {
    if (res.success && res.data) allowRegister.value = !!(res.data as any).register_enabled
  }).catch(() => {})
})

onUnmounted(() => {
  if (captchaImg.value && captchaImg.value.startsWith('blob:')) URL.revokeObjectURL(captchaImg.value)
})
</script>

<style scoped>
.auth-page { min-height: 100vh; display: flex; align-items: center; justify-content: center; position: relative; overflow: hidden; }
.auth-bg { position: fixed; inset: 0; z-index: 0; }
.gradient-layer { position: absolute; inset: 0; background: linear-gradient(135deg, #764ba2 0%, #667eea 100%); }
.dark .gradient-layer { background: linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%); }
.particles-layer { position: absolute; inset: 0; }
.particle { position: absolute; background: rgba(255,255,255,0.3); border-radius: 50%; animation: particle-float linear infinite; }
@keyframes particle-float { 0%,100%{transform:translateY(0) scale(1);opacity:.3}50%{transform:translateY(-20px) scale(1.2);opacity:.6} }
.auth-card { position: relative; z-index: 1; width: 420px; max-width: 92vw; padding: 40px 36px 32px; background: rgba(255,255,255,0.92); backdrop-filter: blur(20px); border-radius: 16px; box-shadow: 0 20px 60px rgba(0,0,0,0.15); border: 1px solid rgba(255,255,255,0.3); }
.dark .auth-card { background: rgba(30,30,40,0.92); border: 1px solid rgba(255,255,255,0.08); }
.auth-header { text-align: center; margin-bottom: 32px; }
.auth-logo { margin-bottom: 12px; }
.logo-svg { width: 48px; height: 48px; }
.auth-title { font-size: 24px; font-weight: 700; color: var(--n-text-color); margin: 0; }
.auth-subtitle { font-size: 14px; color: var(--n-text-color-3); margin: 4px 0 0; }
.auth-form { display: flex; flex-direction: column; gap: 16px; }
.form-field { display: flex; flex-direction: column; gap: 6px; }
.field-label { font-size: 13px; font-weight: 500; color: var(--n-text-color-2); }
.field-error { font-size: 12px; color: #d03050; }
.captcha-row { display: flex; gap: 12px; align-items: center; }
.captcha-input { flex: 1; }
.captcha-img-wrap { width: 120px; height: 40px; cursor: pointer; border-radius: 6px; overflow: hidden; display: flex; align-items: center; justify-content: center; background: var(--n-color); border: 1px solid var(--n-border-color); flex-shrink: 0; }
.captcha-img { width: 100%; height: 100%; object-fit: cover; }
.captcha-placeholder { font-size: 16px; color: var(--n-text-color-3); }
.auth-btn { margin-top: 4px; }
.reg-closed-warning { background: rgba(208,48,80,0.1); color: #d03050; padding: 10px 16px; border-radius: 8px; font-size: 14px; text-align: center; }
.auth-link { text-align: center; font-size: 14px; }
.auth-link a { color: #6366f1; text-decoration: none; }
.auth-link a:hover { text-decoration: underline; }
.auth-footer { text-align: center; margin-top: 20px; }
.lang-toggle { cursor: pointer; font-size: 13px; color: var(--n-text-color-3); user-select: none; }
.lang-toggle:hover { color: var(--n-text-color); }
.toggle-pwd { cursor: pointer; display: flex; align-items: center; opacity: 0.6; transition: opacity 0.2s; }
.toggle-pwd:hover { opacity: 1; }
.animate-scale-in { animation: scale-in 0.4s ease-out; }
@keyframes scale-in { from{opacity:0;transform:scale(.92)}to{opacity:1;transform:scale(1)} }
.animate-slide-in-up { animation: slide-in-up 0.5s ease-out both; }
.stagger-1{animation-delay:.1s}.stagger-2{animation-delay:.2s}.stagger-3{animation-delay:.3s}.stagger-4{animation-delay:.4s}.stagger-5{animation-delay:.5s}.stagger-6{animation-delay:.6s}.stagger-7{animation-delay:.7s}
@keyframes slide-in-up { from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)} }
</style>
