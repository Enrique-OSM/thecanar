<script setup lang="ts">
import Camera from 'simple-vue-camera';
import { ref, onBeforeUnmount } from 'vue';

// Interfaz para las opciones de snapshot
interface SnapshotOptions {
  type?: string;
  quality?: number;
}

// Interfaz para definir la estructura de las fotos capturadas
interface CapturedPhoto {
  id: number;
  url: string; // URL temporal de la foto original para el navegador
  blob: Blob;  // El objeto binario (Blob) listo para enviar a la API
  isSending: boolean;
  processedUrl: string | null; // URL del resultado de la API (cabello teñido)
  isProcessed: boolean;
}

// Referencia para acceder a los métodos de la cámara
const cameraRef = ref<InstanceType<typeof Camera> | null>(null);

// ARRAY para almacenar el historial de fotos capturadas
const capturedPhotos = ref<CapturedPhoto[]>([]);
let nextPhotoId = 1;

const isLoading = ref(false);
const cameraStatus = ref<string>('Esperando permiso para acceder a la cámara...');
const error = ref<string | null>(null);

// Configuración de la API usando variables de entorno
const YOUCAM_API_KEY = import.meta.env.VITE_SECRET_API_KEY; // API key from .env file
const YOUCAM_ENDPOINT = import.meta.env.VITE_API_URL || "https://api.youcam.com/v1/haircolor"; // Endpoint from .env or fallback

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
    // 1. Capturar la foto como un Blob (asegúrate de que sea un PNG para mejor calidad)
    const blob = await cameraRef.value.snapshot({
      width: 640,
      height: 480
    }) as Blob;

    if (blob) {
      // 2. Crear una URL temporal para el navegador
      const url = URL.createObjectURL(blob);
      
      // 3. Crear el objeto de la foto y añadirlo al historial
      capturedPhotos.value.push({ 
        id: nextPhotoId++,
        url,
        blob,
        isSending: false,
        processedUrl: null,
        isProcessed: false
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
 * Función CLAVE: Envía la foto a la API de YouCam para el cambio de color.
 * @param photo - La foto capturada que incluye el Blob
 */
const sendPhotoToApi = async (photo: CapturedPhoto) => {
  if (photo.isSending) return;

  photo.isSending = true;
  photo.processedUrl = null;
  photo.isProcessed = false;
  
  cameraStatus.value = `Preparando para enviar foto ${photo.id} a YouCam...`;
  console.log(`Enviando foto ${photo.id} al servicio de cambio de color de cabello.`);

  // PASO 1: Crear FormData para la solicitud multipart
  const formData = new FormData();
  
  // PASO 2: Adjuntar la imagen (el Blob)
  // El nombre del campo ('image' o 'file') debe coincidir con la documentación de la API de YouCam
  formData.append('image', photo.blob, `user_photo_${photo.id}.png`); 
  
  // PASO 3: Adjuntar los parámetros de la IA
  // Aquí especificas el color deseado (ej: 'blue', 'pink', 'red')
  formData.append('hair_color', 'blue'); 
  formData.append('api_key', YOUCAM_API_KEY); // Puede que la API Key deba ir en el header

  // --- INICIO DE LLAMADA FETCH REAL (Adaptado a YouCam) ---
  
  // En un entorno real (si el endpoint simula respuesta):
  try {
    // const response = await fetch(YOUCAM_ENDPOINT, {
    //   method: 'POST',
    //   body: formData, // FormData maneja las cabeceras Content-Type automáticamente
    //   // Algunas APIs requieren la clave en el header Authorization
    //   // headers: {
    //   //   'Authorization': `Bearer ${YOUCAM_API_KEY}`
    //   // }
    // });
    
    // if (!response.ok) {
    //   throw new Error(`Error en la API: ${response.statusText}`);
    // }
    
    // const result = await response.json();
    
    // // La respuesta de la API probablemente tiene una URL de la imagen procesada
    // const processedImageURL = result.data.processed_image_url; 
    
    // photo.processedUrl = processedImageURL;
    // photo.isProcessed = true;

    // --- SIMULACIÓN DE RESPUESTA EXITOSA (con imagen de muestra) ---
    await new Promise(resolve => setTimeout(resolve, 2500)); 
    photo.processedUrl = 'https://placehold.co/600x600/FF00FF/ffffff?text=Cabello+Azul+IA';
    photo.isProcessed = true;
    
    cameraStatus.value = `¡Foto ${photo.id} procesada con éxito (Cabello Azul)!`;
    console.log(`Foto ${photo.id} procesada y recibida de YouCam.`);
  } catch (err) {
    console.error("Error al enviar o procesar la API de YouCam:", err);
    error.value = `Fallo al procesar foto ${photo.id}. Revisa la consola.`;
    cameraStatus.value = 'Fallo en procesamiento de YouCam.';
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
  <div class="camera-container p-4 bg-white rounded-xl shadow-2xl max-w-4xl mx-auto font-sans">
    <h2 class="text-3xl font-extrabold mb-6 text-center text-indigo-800">YouCam AI Hair Color (Simulación)</h2>
    
    <!-- Sección de la Cámara -->
    <div class="mb-6 border-b pb-6 border-gray-100">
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
          class="bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 px-8 rounded-full shadow-xl transition duration-300 transform hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed flex items-center space-x-2"
        >
          <svg v-if="isLoading" class="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
          <span v-if="isLoading">Capturando...</span>
          <span v-else>📸 Tomar Foto</span>
        </button>
        <p class="mt-3 text-sm font-medium" :class="{'text-red-600 font-semibold': error, 'text-gray-600': !error}">
            Estado: {{ error || cameraStatus }}
        </p>
      </div>
    </div>

    <!-- Sección de Fotos Capturadas (Historial / Carpeta) -->
    <section v-if="capturedPhotos.length > 0" class="mt-8 pt-6">
        <h3 class="text-xl font-bold mb-4 text-indigo-700">Galería de Pruebas ({{ capturedPhotos.length }})</h3>
        
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div 
                v-for="photo in capturedPhotos" 
                :key="photo.id" 
                class="photo-card p-3 border border-gray-200 rounded-xl shadow-lg bg-gray-50 flex flex-col transition hover:shadow-xl"
            >
                <p class="text-center text-sm font-medium mb-2 text-gray-700">Foto Original ({{ photo.id }})</p>
                <!-- IMAGEN ORIGINAL -->
                <img :src="photo.url" :alt="`Foto original ${photo.id}`" class="w-full h-auto rounded-lg mb-4 object-cover aspect-square border-2 border-indigo-300" />
                
                <p class="text-center text-sm font-medium mb-2 text-gray-700">Resultado YouCam</p>
                <!-- IMAGEN PROCESADA -->
                <div class="relative w-full aspect-square mb-4">
                  <img v-if="photo.isProcessed && photo.processedUrl" :src="photo.processedUrl" :alt="`Foto procesada ${photo.id}`" class="w-full h-full rounded-lg object-cover border-2 border-pink-500" />
                  <div v-else class="w-full h-full bg-gray-200 rounded-lg flex items-center justify-center text-center text-gray-500 text-sm border-2 border-dashed border-gray-400">
                      {{ photo.isSending ? 'Procesando...' : 'Sin procesar' }}
                  </div>

                  <!-- Indicador de Carga -->
                  <div v-if="photo.isSending" class="absolute inset-0 bg-white/70 flex items-center justify-center rounded-lg">
                      <svg class="animate-spin h-8 w-8 text-pink-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                  </div>
                </div>


                <button 
                    @click="sendPhotoToApi(photo)"
                    :disabled="photo.isSending"
                    class="mt-auto text-sm bg-pink-600 hover:bg-pink-700 text-white font-bold py-2 px-3 rounded-full transition disabled:opacity-50 disabled:cursor-wait shadow-md hover:shadow-lg"
                >
                    {{ photo.isProcessed ? '✅ Reprocesar' : '✨ Teñir Cabello (Azul)' }}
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
