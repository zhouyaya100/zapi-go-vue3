import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const routes: RouteRecordRaw[] = [
  // ========== Public Routes ==========
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: { title: 'Login', requiresAuth: false },
  },
  {
    path: '/register',
    name: 'Register',
    component: () => import('@/views/Register.vue'),
    meta: { title: 'Register', requiresAuth: false },
  },

  // ========== Admin Routes ==========
  {
    path: '/admin/dashboard',
    name: 'AdminDashboard',
    component: () => import('@/views/admin/Dashboard.vue'),
    meta: { requiresAuth: true, requiredRole: ['admin'], title: 'Dashboard', icon: 'dashboard' },
  },
  {
    path: '/admin/channels',
    name: 'AdminChannels',
    component: () => import('@/views/admin/Channels.vue'),
    meta: { requiresAuth: true, requiredRole: ['admin'], title: 'Channels', icon: 'server' },
  },
  {
    path: '/admin/upstream-groups',
    name: 'AdminUpstreamGroups',
    component: () => import('@/views/admin/UpstreamGroups.vue'),
    meta: { requiresAuth: true, requiredRole: ['admin'], title: 'Upstream Groups', icon: 'git-merge' },
  },
  {
    path: '/admin/groups',
    name: 'AdminGroups',
    component: () => import('@/views/admin/Groups.vue'),
    meta: { requiresAuth: true, requiredRole: ['admin'], title: 'Groups', icon: 'group' },
  },
  {
    path: '/admin/users',
    name: 'AdminUsers',
    component: () => import('@/views/admin/Users.vue'),
    meta: { requiresAuth: true, requiredRole: ['admin'], title: 'Users', icon: 'people' },
  },
  {
    path: '/admin/tokens',
    name: 'AdminTokens',
    component: () => import('@/views/admin/Tokens.vue'),
    meta: { requiresAuth: true, requiredRole: ['admin'], title: 'Tokens', icon: 'key' },
  },
  {
    path: '/admin/logs',
    name: 'AdminLogs',
    component: () => import('@/views/admin/Logs.vue'),
    meta: { requiresAuth: true, requiredRole: ['admin'], title: 'Logs', icon: 'log' },
  },
  {
    path: '/admin/usage',
    name: 'AdminUsage',
    component: () => import('@/views/admin/Usage.vue'),
    meta: { requiresAuth: true, requiredRole: ['admin'], title: 'Usage', icon: 'chart' },
  },
  {
    path: '/admin/settings',
    name: 'AdminSettings',
    component: () => import('@/views/admin/Settings.vue'),
    meta: { requiresAuth: true, requiredRole: ['admin'], title: 'Settings', icon: 'settings', superAdminOnly: true },
  },

  // ========== Operator Routes ==========
  {
    path: '/operator/dashboard',
    name: 'OperatorDashboard',
    component: () => import('@/views/operator/Dashboard.vue'),
    meta: { requiresAuth: true, requiredRole: ['operator', 'admin'], title: 'Dashboard', icon: 'dashboard' },
  },
  {
    path: '/operator/logs',
    name: 'OperatorLogs',
    component: () => import('@/views/operator/Logs.vue'),
    meta: { requiresAuth: true, requiredRole: ['operator', 'admin'], title: 'Logs', icon: 'log' },
  },
  {
    path: '/operator/usage',
    name: 'OperatorUsage',
    component: () => import('@/views/operator/Usage.vue'),
    meta: { requiresAuth: true, requiredRole: ['operator', 'admin'], title: 'Usage', icon: 'chart' },
  },

  // ========== User Routes ==========
  {
    path: '/user/dashboard',
    name: 'UserDashboard',
    component: () => import('@/views/user/Dashboard.vue'),
    meta: { requiresAuth: true, requiredRole: ['user', 'operator', 'admin'], title: 'Dashboard', icon: 'dashboard' },
  },
  {
    path: '/user/logs',
    name: 'UserLogs',
    component: () => import('@/views/user/Logs.vue'),
    meta: { requiresAuth: true, requiredRole: ['user', 'operator', 'admin'], title: 'Logs', icon: 'log' },
  },
  {
    path: '/user/my-tokens',
    name: 'UserTokens',
    component: () => import('@/views/user/Tokens.vue'),
    meta: { requiresAuth: true, requiredRole: ['user', 'operator', 'admin'], title: 'My Tokens', icon: 'key' },
  },
  {
    path: '/user/my-usage',
    name: 'UserUsage',
    component: () => import('@/views/user/Usage.vue'),
    meta: { requiresAuth: true, requiredRole: ['user', 'operator', 'admin'], title: 'My Usage', icon: 'chart' },
  },

  // ========== Shared Routes ==========
  {
    path: '/notifications',
    name: 'Notifications',
    component: () => import('@/views/Notifications.vue'),
    meta: { requiresAuth: true, title: 'Notifications', icon: 'bell' },
  },
  {
    path: '/guide',
    name: 'Guide',
    component: () => import('@/views/Guide.vue'),
    meta: { requiresAuth: true, title: 'Guide', icon: 'book' },
  },

  // ========== Default Redirect ==========
  {
    path: '/',
    redirect: '/dashboard',
  },
  {
    path: '/dashboard',
    redirect: () => {
      const stored = localStorage.getItem('user')
      if (stored) {
        try {
          const user = JSON.parse(stored)
          if (user.role === 'admin') return '/admin/dashboard'
          if (user.role === 'operator') return '/operator/dashboard'
          return '/user/dashboard'
        } catch {
          // ignore
        }
      }
      return '/login'
    },
  },

  // ========== Catch-all ==========
  {
    path: '/:pathMatch(.*)*',
    redirect: '/dashboard',
  },
]

const router = createRouter({
  history: createWebHistory('/'),
  routes,
})

// ========== Navigation Guards ==========
router.beforeEach((to, _from, next) => {
  const auth = useAuthStore()

  // Restore session if not already done
  if (!auth.currentUser) {
    auth.restoreSession()
  }

  const requiresAuth = to.meta.requiresAuth !== false
  const requiredRole = to.meta.requiredRole as string[] | undefined
  const superAdminOnly = to.meta.superAdminOnly as boolean | false

  // Public routes
  if (!requiresAuth) {
    // If already logged in, redirect away from login/register
    if (auth.isLoggedIn && (to.name === 'Login' || to.name === 'Register')) {
      if (auth.isAdmin) return next('/admin/dashboard')
      if (auth.isOperator) return next('/operator/dashboard')
      return next('/user/dashboard')
    }
    return next()
  }

  // Requires auth but not logged in
  if (!auth.isLoggedIn) {
    return next({ path: '/login', query: { redirect: to.fullPath } })
  }

  // Super admin only check
  if (superAdminOnly && !auth.isSuperAdmin) {
    return next('/admin/dashboard')
  }

  // Role-based check
  if (requiredRole && requiredRole.length > 0) {
    if (!requiredRole.includes(auth.userRole!)) {
      // Redirect to the user's own dashboard based on role
      if (auth.isAdmin) return next('/admin/dashboard')
      if (auth.isOperator) return next('/operator/dashboard')
      return next('/user/dashboard')
    }
  }

  next()
})

router.afterEach((to) => {
  const title = to.meta.title as string | undefined
  document.title = title ? `${title} - ZAPI` : 'ZAPI'
})

export default router
