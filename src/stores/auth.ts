import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { authApi, setToken, removeToken } from '@/utils/api'
import type { User, LoginForm, RegisterForm, ChangePasswordForm } from '@/types'
import router from '@/router'

export const useAuthStore = defineStore('auth', () => {
  // ========== State ==========
  const currentUser = ref<User | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  // ========== Computed ==========
  const isLoggedIn = computed(() => !!currentUser.value)

  const userRole = computed(() => currentUser.value?.role ?? null)

  const isAdmin = computed(() => currentUser.value?.role === 'admin')

  const isOperator = computed(() => currentUser.value?.role === 'operator')

  const isAdminOrOperator = computed(
    () => currentUser.value?.role === 'admin' || currentUser.value?.role === 'operator',
  )

  const isSuperAdmin = computed(
    () => currentUser.value?.id === 1 && currentUser.value?.role === 'admin',
  )

  // ========== Actions ==========
  function clearError() {
    error.value = null
  }

  async function login(form: LoginForm) {
    loading.value = true
    error.value = null
    try {
      const res = await authApi.login(form)
      if (res.success && res.data) {
        const { token, user } = res.data
        setToken(token)
        localStorage.setItem('user', JSON.stringify(user))
        currentUser.value = user
        // Redirect based on role
        redirectByRole(user.role)
      } else {
        error.value = res.message || 'Login failed'
      }
    } catch (e: any) {
      error.value = e.message || 'Login failed'
    } finally {
      loading.value = false
    }
  }

  async function register(form: RegisterForm) {
    loading.value = true
    error.value = null
    try {
      const res = await authApi.register(form)
      if (res.success && res.data) {
        const { token, user } = res.data
        setToken(token)
        localStorage.setItem('user', JSON.stringify(user))
        currentUser.value = user
        redirectByRole(user.role)
      } else {
        error.value = res.message || 'Registration failed'
      }
    } catch (e: any) {
      error.value = e.message || 'Registration failed'
    } finally {
      loading.value = false
    }
  }

  async function fetchMe() {
    try {
      const res = await authApi.me()
      if (res.success && res.data) {
        currentUser.value = res.data
        localStorage.setItem('user', JSON.stringify(res.data))
      }
    } catch {
      // token invalid
      logout()
    }
  }

  async function changePassword(form: ChangePasswordForm) {
    loading.value = true
    error.value = null
    try {
      const res = await authApi.changePassword(form)
      if (!res.success) {
        error.value = res.message || 'Password change failed'
      }
      return res
    } catch (e: any) {
      error.value = e.message || 'Password change failed'
      throw e
    } finally {
      loading.value = false
    }
  }

  function logout() {
    currentUser.value = null
    removeToken()
    localStorage.removeItem('user')
    router.push('/login')
  }

  function restoreSession() {
    const stored = localStorage.getItem('user')
    if (stored) {
      try {
        currentUser.value = JSON.parse(stored)
      } catch {
        localStorage.removeItem('user')
      }
    }
  }

  function redirectByRole(role: string) {
    switch (role) {
      case 'admin':
        router.push('/admin/dashboard')
        break
      case 'operator':
        router.push('/operator/dashboard')
        break
      default:
        router.push('/user/dashboard')
    }
  }

  return {
    currentUser,
    loading,
    error,
    isLoggedIn,
    userRole,
    isAdmin,
    isOperator,
    isAdminOrOperator,
    isSuperAdmin,
    login,
    register,
    fetchMe,
    changePassword,
    logout,
    restoreSession,
    clearError,
  }
})
