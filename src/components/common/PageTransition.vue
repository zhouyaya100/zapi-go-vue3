<template>
  <router-view v-slot="{ Component }">
    <transition name="page-fade-slide" mode="out-in">
      <component :is="Component" :key="$route.path" />
    </transition>
  </router-view>
</template>

<script setup lang="ts">
// PageTransition provides fade + slide transition for route changes
</script>

<style scoped>
.page-fade-slide-enter-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.page-fade-slide-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.page-fade-slide-enter-from {
  opacity: 0;
  transform: translateY(12px);
}

.page-fade-slide-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
