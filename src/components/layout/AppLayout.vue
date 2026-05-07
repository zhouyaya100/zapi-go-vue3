<template>
  <div class="app-layout" :class="{ 'app-layout--dark': appStore.isDark }">
    <!-- Particle Background -->
    <particle-network :scroll-y="scrollY" />

    <!-- Sidebar -->
    <aside class="app-layout__sider" :class="{ 'app-layout__sider--collapsed': !appStore.sidebarOpen }">
      <side-nav />
    </aside>

    <!-- Main Content -->
    <div class="app-layout__main">
      <!-- Top Bar -->
      <top-bar />

      <!-- Scrollable Content -->
      <div class="app-layout__content" ref="contentRef" @scroll="handleScroll">
        <!-- Hamburger Toggle -->
        <button class="app-layout__hamburger" @click="toggleSidebar">
          <n-icon :size="20">
            <menu-outline v-if="!appStore.sidebarOpen" />
            <close-outline v-else />
          </n-icon>
        </button>

        <!-- Page Content -->
        <page-transition />
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { NIcon } from 'naive-ui'
import { MenuOutline, CloseOutline } from '@vicons/ionicons5'
import { useAppStore } from '@/stores/app'
import SideNav from './SideNav.vue'
import TopBar from './TopBar.vue'
import ParticleNetwork from '@/components/common/ParticleNetwork.vue'
import PageTransition from '@/components/common/PageTransition.vue'

const appStore = useAppStore()

const contentRef = ref<HTMLElement | null>(null)
const scrollY = ref(0)

function handleScroll() {
  scrollY.value = contentRef.value?.scrollTop ?? 0
}

function toggleSidebar() {
  if (appStore.sidebarOpen) {
    appStore.closeSidebar()
  } else {
    appStore.openSidebar()
  }
}

// Auto-collapse sidebar on small screens
function handleResize() {
  if (window.innerWidth < 768) {
    appStore.closeSidebar()
  }
}

onMounted(() => {
  handleResize()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
})
</script>

<style scoped>
.app-layout {
  display: flex;
  height: 100vh;
  width: 100vw;
  position: relative;
  overflow: hidden;
}

.app-layout--dark {
  background-color: #18181c;
}

/* Sidebar */
.app-layout__sider {
  width: 260px;
  min-width: 260px;
  transition: width 0.3s ease, min-width 0.3s ease;
  overflow: hidden;
  position: relative;
  z-index: 10;
  display: flex;
  flex-direction: column;
  background: var(--n-color, #1e1e20);
  border-right: 1px solid var(--n-border-color, rgba(255, 255, 255, 0.06));
}

.app-layout__sider--collapsed {
  width: 0;
  min-width: 0;
  border-right: none;
}

/* Main */
.app-layout__main {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  position: relative;
  z-index: 5;
  background: var(--n-body-color, transparent);
}

/* Content area */
.app-layout__content {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  position: relative;
}

/* Hamburger button */
.app-layout__hamburger {
  position: fixed;
  top: 8px;
  left: 8px;
  z-index: 100;
  width: 36px;
  height: 36px;
  border-radius: 8px;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--n-color, rgba(30, 30, 32, 0.8));
  color: var(--n-text-color, #fff);
  backdrop-filter: blur(8px);
  transition: opacity 0.2s, transform 0.2s;
  opacity: 0.7;
}

.app-layout__hamburger:hover {
  opacity: 1;
  transform: scale(1.05);
}

@media (min-width: 769px) {
  .app-layout__hamburger {
    display: none;
  }
}

@media (max-width: 768px) {
  .app-layout__sider {
    position: fixed;
    top: 0;
    left: 0;
    height: 100vh;
    z-index: 50;
    background: var(--n-color, #1e1e20);
  }

  .app-layout__content {
    padding: 12px;
    padding-top: 48px;
  }
}
</style>
