<script setup lang="ts">
// Importamos el componente de la librería
import Camera from 'simple-vue-camera';
import { ref } from 'vue';

// Referencia para acceder a los métodos de la cámara
const cameraRef = ref<InstanceType<typeof Camera> | null>(null);

// Variable para almacenar la URL de la foto tomada
const photoUrl = ref<string | null>(null);
const isLoading = ref(false);
const error = ref<string | null>(null);

/**
 * Función para tomar la foto.
 * @returns {Promise<void>}
 */
const takePhoto = async () => {
  if (!cameraRef.value) {
    error.value = "Componente de cámara no inicializado.";
    return;
  }

  isLoading.value = true;
  error.value = null;

  try {
    // 1. Capturar la foto como un Blob
    const blob = await cameraRef.value.snapshot();

    if (blob) {
      // 2. Liberar cualquier URL anterior para evitar fugas de memoria
      if (photoUrl.value) {
        URL.revokeObjectURL(photoUrl.value);
      }
      
      // 3. Crear una nueva URL temporal para mostrar la imagen
      photoUrl.value = URL.createObjectURL(blob);
      console.log('Foto capturada con éxito. Blob:', blob);
      // Aquí podrías añadir lógica para subir el 'blob' a un servidor.
    }
  } catch (err) {
    error.value = "Error al acceder o tomar la foto de la cámara. Asegúrate de dar los permisos.";
    console.error("Error al tomar foto:", err);
  } finally {
    isLoading.value = false;
  }
};
</script>

<template>
  <div class="camera-container p-4 bg-gray-100 rounded-lg shadow-xl max-w-xl mx-auto">
    <h2 class="text-2xl font-bold mb-4 text-center text-indigo-700">Captura de Foto</h2>
    
    <!-- Componente de la cámara -->
    <div class="video-preview border-4 border-indigo-500 rounded-lg overflow-hidden mb-4 bg-black">
      <Camera 
        ref="cameraRef" 
        :resolution="{ width: 640, height: 480 }" 
        autoplay 
        playsinline
        class="w-full h-auto"
      />
    </div>

    <!-- Botón de acción -->
    <div class="flex justify-center mb-4">
      <button 
        @click="takePhoto"
        :disabled="isLoading"
        class="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 px-6 rounded-full shadow-lg transition duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <span v-if="isLoading">Cargando...</span>
        <span v-else>📸 Tomar Foto</span>
      </button>
    </div>

    <!-- Mensajes de estado -->
    <p v-if="error" class="text-red-600 text-center mt-2">{{ error }}</p>

    <!-- Previsualización de la foto -->
    <div v-if="photoUrl" class="photo-preview mt-4 border-2 border-green-500 rounded-lg p-2 bg-white">
      <h3 class="text-lg font-semibold text-center mb-2">Foto Capturada</h3>
      <img :src="photoUrl" alt="Foto Capturada" class="w-full h-auto rounded" />
      <p class="text-sm text-gray-500 text-center mt-2">La foto se muestra localmente.</p>
    </div>
  </div>
</template>

<style scoped>
/* No se necesitan estilos complejos, pero aseguramos que la cámara se vea bien */
.video-preview {
  aspect-ratio: 4/3; /* Proporción estándar de video */
}
</style>
