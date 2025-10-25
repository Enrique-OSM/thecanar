<script setup lang="ts">
// Mostrar la landing page principal (marketing) — reemplaza la vista landscape
import LandingPage from './components/LandingPage.vue';

</script>

<template>
  <div class="min-h-screen bg-gray-50 p-8">
    <LandingPage />
  </div>
</template>

<style scoped>
.logo {
  height: 6em;
  padding: 1.5em;
  will-change: filter;
  transition: filter 300ms;
}
.logo:hover {
  filter: drop-shadow(0 0 2em #646cffaa);
}
.logo.vue:hover {
  filter: drop-shadow(0 0 2em #42b883aa);
}
</style>