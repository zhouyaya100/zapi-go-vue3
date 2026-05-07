import { defineStore } from 'pinia'
import { ref } from 'vue'
import { dashboardApi, logApi, operatorApi, myApi } from '@/utils/api'

function daysAgo(n: number): string {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d.toISOString().slice(0, 10)
}

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

export const useDashboardStore = defineStore('dashboard', () => {
  // Admin
  const adminDashboard = ref<any>(null)
  const adminChartDateFrom = ref(daysAgo(30))
  const adminChartDateTo = ref(today())
  const adminChartData = ref<any[]>([])
  const adminModelStats = ref<any[]>([])
  const adminLoading = ref(false)

  async function fetchAdminDashboard() {
    adminLoading.value = true
    try {
      const res = await dashboardApi.admin()
      if (res.success && res.data) {
        adminDashboard.value = res.data
        adminModelStats.value = res.data.model_stats || []
      }
    } finally {
      adminLoading.value = false
    }
  }

  async function fetchAdminChart() {
    try {
      const params: Record<string, unknown> = {
        date_from: adminChartDateFrom.value,
        date_to: adminChartDateTo.value,
        group_by: 'day',
      }
      const res = await dashboardApi.usage(params)
      if (res.success && res.data) {
        adminChartData.value = res.data as any || []
      }
    } catch { /* ignore */ }
  }

  function setAdminDateRange(from: string, to: string) {
    adminChartDateFrom.value = from
    adminChartDateTo.value = to
  }

  function resetAdmin() {
    adminDashboard.value = null
    adminChartData.value = []
    adminModelStats.value = []
    adminChartDateFrom.value = daysAgo(30)
    adminChartDateTo.value = today()
  }

  // Operator
  const operatorDashboard = ref<any>(null)
  const operatorChartDateFrom = ref(daysAgo(30))
  const operatorChartDateTo = ref(today())
  const operatorChartData = ref<any[]>([])
  const operatorModelStats = ref<any[]>([])
  const operatorLoading = ref(false)

  async function fetchOperatorDashboard() {
    operatorLoading.value = true
    try {
      const res = await dashboardApi.admin()
      if (res.success && res.data) {
        operatorDashboard.value = res.data
        operatorModelStats.value = res.data.model_stats || []
      }
    } finally {
      operatorLoading.value = false
    }
  }

  async function fetchOperatorChart() {
    try {
      const params: Record<string, unknown> = {
        date_from: operatorChartDateFrom.value,
        date_to: operatorChartDateTo.value,
        group_by: 'day',
      }
      const res = await operatorApi.usage(params)
      if (res.success && res.data) {
        operatorChartData.value = res.data as any || []
      }
    } catch { /* ignore */ }
  }

  function setOperatorDateRange(from: string, to: string) {
    operatorChartDateFrom.value = from
    operatorChartDateTo.value = to
  }

  function resetOperator() {
    operatorDashboard.value = null
    operatorChartData.value = []
    operatorModelStats.value = []
    operatorChartDateFrom.value = daysAgo(30)
    operatorChartDateTo.value = today()
  }

  // User
  const userDashboard = ref<any>(null)
  const userChartDateFrom = ref(daysAgo(30))
  const userChartDateTo = ref(today())
  const userChartData = ref<any[]>([])
  const userModelStats = ref<any[]>([])
  const userLoading = ref(false)

  async function fetchUserDashboard() {
    userLoading.value = true
    try {
      const res = await myApi.dashboard()
      if (res.success && res.data) {
        userDashboard.value = res.data
        userModelStats.value = res.data.model_stats || []
      }
    } finally {
      userLoading.value = false
    }
  }

  async function fetchUserChart() {
    try {
      const params: Record<string, unknown> = {
        date_from: userChartDateFrom.value,
        date_to: userChartDateTo.value,
        group_by: 'day',
      }
      const res = await myApi.usage(params)
      if (res.success && res.data) {
        userChartData.value = res.data as any || []
      }
    } catch { /* ignore */ }
  }

  function setUserDateRange(from: string, to: string) {
    userChartDateFrom.value = from
    userChartDateTo.value = to
  }

  function resetUser() {
    userDashboard.value = null
    userChartData.value = []
    userModelStats.value = []
    userChartDateFrom.value = daysAgo(30)
    userChartDateTo.value = today()
  }

  function resetAll() {
    resetAdmin()
    resetOperator()
    resetUser()
  }

  return {
    adminDashboard, adminChartDateFrom, adminChartDateTo, adminChartData, adminModelStats, adminLoading,
    fetchAdminDashboard, fetchAdminChart, setAdminDateRange, resetAdmin,
    operatorDashboard, operatorChartDateFrom, operatorChartDateTo, operatorChartData, operatorModelStats, operatorLoading,
    fetchOperatorDashboard, fetchOperatorChart, setOperatorDateRange, resetOperator,
    userDashboard, userChartDateFrom, userChartDateTo, userChartData, userModelStats, userLoading,
    fetchUserDashboard, fetchUserChart, setUserDateRange, resetUser,
    resetAll,
  }
})
