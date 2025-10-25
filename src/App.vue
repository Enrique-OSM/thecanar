<script setup lang="ts">
import HelloWorld from './components/HelloWorld.vue'
// PASO 1: Importar el componente de la cámara
import CameraComponent from './components/camara.vue'
</script>

<template>
  <div class="min-h-screen bg-gray-50 p-8">
    
    <!-- --- PASO 2: USAR EL COMPONENTE DE LA CÁMARA --- -->
    <CameraComponent />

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