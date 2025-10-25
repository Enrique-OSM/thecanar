<script setup lang="ts">
import Camera from 'simple-vue-camera';
import { ref, onBeforeUnmount } from 'vue';

// Interfaz para definir la estructura de las fotos capturadas
interface CapturedPhoto {
  id: number;
  url: string; // URL temporal para mostrar la foto en el navegador
  blob: Blob;  // El objeto binario (Blob) listo para enviar a la API
  isSending: boolean;
}

// Referencia para acceder a los métodos de la cámara
const cameraRef = ref<InstanceType<typeof Camera> | null>(null);

// ARRAY para almacenar el historial de fotos capturadas
const capturedPhotos = ref<CapturedPhoto[]>([]);
let nextPhotoId = 1;

const isLoading = ref(false);
const cameraStatus = ref<string>('Esperando permiso para acceder a la cámara...');
const error = ref<string | null>(null);

/**
 * Captura la foto y la añade al array de historial.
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
      // 2. Crear una URL temporal para el navegador
      const url = URL.createObjectURL(blob);
      
      // 3. Crear el objeto de la foto y añadirlo al historial
      capturedPhotos.value.push({ 
        id: nextPhotoId++,
        url,
        blob,
        isSending: false
      });
      
      cameraStatus.value = `¡Foto ${nextPhotoId - 1} capturada!`;
      console.log(`Foto ${nextPhotoId - 1} Blob capturado y guardado.`);
    }
  } catch (err) {
    error.value = "Error al acceder o tomar la foto de la cámara. Asegúrate de dar los permisos.";
    console.error("Error al tomar foto:", err);
  } finally {
    isLoading.value = false;
  }
};

/**
 * SIMULA el envío de una foto al API
 * @param photo - La foto capturada que incluye el Blob
 */
const sendPhotoToApi = async (photo: CapturedPhoto) => {
  photo.isSending = true;
  console.log(`Preparando para enviar foto ${photo.id}...`);

  // --- PASO CLAVE: PREPARACIÓN DEL BLOB PARA LA API ---
  const formData = new FormData();
  // 'image_file' es el nombre que tu API esperaría para el archivo
  // 'photo.png' es el nombre de archivo que se le dará al blob
  formData.append('image_file', photo.blob, `photo_${photo.id}.png`);
  // Puedes agregar otros datos necesarios para la API
  formData.append('metadata', JSON.stringify({ userId: 123, location: 'VueApp' }));

  // --- SIMULACIÓN DE LLAMADA FETCH ---
  // Reemplaza esto con tu endpoint real (ej: 'https://tu-api.com/upload')
  const apiEndpoint = 'https://jsonplaceholder.typicode.com/posts'; 

  // Simulación de espera para ver el estado de carga
  await new Promise(resolve => setTimeout(resolve, 1500)); 

  try {
    // En un caso real, usarías 'POST'
    // const response = await fetch(apiEndpoint, {
    //   method: 'POST',
    //   body: formData,
    //   // Las cabeceras como 'Content-Type' se establecen automáticamente
    //   // por el navegador cuando usas FormData, NO las agregues manualmente.
    // });
    
    // if (!response.ok) {
    //   throw new Error(`Error en la API: ${response.statusText}`);
    // }
    // const result = await response.json();
    // console.log("API Respuesta Exitosa:", result);

    console.log(`Simulación: Foto ${photo.id} preparada para ser enviada. Contenido del FormData:`, formData.get('image_file'));
    cameraStatus.value = `Foto ${photo.id} enviada (simulación).`;
    
  } catch (err) {
    console.error("Error al enviar a la API:", err);
    cameraStatus.value = `Fallo al enviar foto ${photo.id}.`;
  } finally {
    photo.isSending = false;
  }
};


// Hook de ciclo de vida para liberar memoria
onBeforeUnmount(() => {
  // Liberar todas las URLs temporales creadas para el historial de fotos
  capturedPhotos.value.forEach(photo => {
    URL.revokeObjectURL(photo.url);
  });
});

</script>

<template>
  <div class="camera-container p-4 bg-white rounded-xl shadow-2xl max-w-2xl mx-auto font-sans">
    <h2 class="text-3xl font-extrabold mb-6 text-center text-indigo-800">Cámara y Galería de Capturas</h2>
    
    <!-- Sección de la Cámara -->
    <div class="mb-6">
      <div class="video-preview border-4 border-indigo-500 rounded-lg overflow-hidden mb-4 bg-black shadow-lg">
        <Camera 
          ref="cameraRef" 
          :resolution="{ width: 640, height: 480 }" 
          autoplay 
          playsinline
          class="w-full h-auto"
          @error="(err: any) => { error = err.message; cameraStatus = 'Error al iniciar la cámara.' }"
          @started="cameraStatus = 'Cámara lista. ¡A capturar!'"
        />
      </div>

      <!-- Botón de acción y estado -->
      <div class="flex justify-center flex-col items-center">
        <button 
          @click="takePhoto"
          :disabled="isLoading"
          class="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-8 rounded-full shadow-xl transition duration-300 transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <span v-if="isLoading">Cargando...</span>
          <span v-else>📸 Tomar Foto</span>
        </button>
        <p class="mt-3 text-sm font-medium" :class="{'text-red-600': error, 'text-gray-600': !error}">
            Estado: {{ error || cameraStatus }}
        </p>
      </div>
    </div>

    <!-- Sección de Fotos Capturadas (Historial / Carpeta) -->
    <section v-if="capturedPhotos.length > 0" class="mt-8 pt-6 border-t border-gray-200">
        <h3 class="text-xl font-semibold mb-4 text-indigo-700">Historial de Fotos ({{ capturedPhotos.length }})</h3>
        
        <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            <div 
                v-for="photo in capturedPhotos" 
                :key="photo.id" 
                class="photo-card p-2 border border-gray-300 rounded-lg shadow-md bg-gray-50 flex flex-col"
            >
                <img :src="photo.url" :alt="`Foto capturada ${photo.id}`" class="w-full h-auto rounded mb-2 object-cover aspect-square" />
                
                <button 
                    @click="sendPhotoToApi(photo)"
                    :disabled="photo.isSending"
                    class="mt-auto text-xs bg-green-500 hover:bg-green-600 text-white font-semibold py-1 px-2 rounded transition disabled:opacity-50 disabled:cursor-wait"
                >
                    <span v-if="photo.isSending">Enviando...</span>
                    <span v-else>📤 Enviar a API</span>
                </button>
            </div>
        </div>
    </section>
  </div>
</template>

<style scoped>
.video-preview {
  /* Proporción estándar de video (ejemplo: 4:3) */
  aspect-ratio: 4/3; 
}
</style>