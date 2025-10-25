<script setup lang="ts">
import Camera from 'simple-vue-camera';
import { ref, onBeforeUnmount } from 'vue';

// Interfaz para las opciones de snapshot (aunque no la usamos directamente, es buena práctica)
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
const YOUCAM_API_KEY = (import.meta.env.VITE_SECRET_API_KEY as string) || ''; 


// ***************************************************************
// ** BLOQUE DE CONFIGURACIÓN CRÍTICO DE LA API (CORREGIDO) **
// ***************************************************************

// 1. URL del Endpoint: AHORA USA EL PROXY LOCAL DE VITE (/api)
//    La ruta completa es: /api + /s2s/v1.0/task/hair-color
const YOUCAM_ENDPOINT = "/api/s2s/v1.0/task/hair-color"; 
const HAIR_COLOR = 'blue'; 

// 2. Cabeceras de Autenticación (¡VERIFICAR EN LA DOCUMENTACIÓN DE YOUCAM!):
//    Asumimos 'x-api-key', el estándar para APIs directas.
const API_KEY_HEADER_NAME = "x-api-key"; 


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
    // FIX: Se mantienen el 'as any' para evitar el error TS, pero se reintroducen 
    // la resolución (640x480) para que la función de captura de la librería trabaje correctamente.
    const blob = await (cameraRef.value.snapshot as any)({
      width: 640, 
      height: 480, 
      type: 'image/jpeg',
      quality: 0.9 
    }) as Blob; 

    if (blob) {
      const url = URL.createObjectURL(blob);
      
      capturedPhotos.value.push({ 
        id: nextPhotoId++,
        url,
        blob,
        isSending: false,
        processedUrl: null,
        isProcessed: false
      });
      
      cameraStatus.value = `¡Foto ${nextPhotoId - 1} capturada!`;
      console.log(`[DEBUG] Foto ${nextPhotoId - 1} Blob capturado y guardado. Tamaño: ${Math.round(blob.size / 1024)} KB`);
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

  // Verificación de API Key 
  if (!YOUCAM_API_KEY || YOUCAM_API_KEY.length < 10) { // Comprobación más robusta
      error.value = "ERROR: La clave VITE_SECRET_API_KEY no está configurada o es inválida.";
      return;
  }
  
  photo.isSending = true;
  photo.processedUrl = null;
  photo.isProcessed = false;
  
  cameraStatus.value = `Preparando para enviar foto ${photo.id} a YouCam...`;

  // PASO 1: Crear FormData para la solicitud multipart
  const formData = new FormData();
  
  // PASO 2: Adjuntar la imagen (el Blob) y el color
  // Usamos 'image' como nombre de campo, debe coincidir con la documentación de YouCam.
  formData.append('image', photo.blob, `user_photo_${photo.id}.jpeg`); 
  formData.append('hair_color', HAIR_COLOR); 

  try {
    console.log(`[DEBUG] Enviando POST a: ${YOUCAM_ENDPOINT}. Tipo de imagen: ${photo.blob.type}`);

    // PASO 3: LLAMADA FETCH REAL 
    // La URL de YouCam es ahora la ruta del proxy: /api/s2s/v1.0/task/hair-color
    const response = await fetch(YOUCAM_ENDPOINT, {
      method: 'POST',
      body: formData, // FormData maneja las cabeceras Content-Type automáticamente
      headers: {
        // AUTENTICACIÓN: Usamos el nuevo header 'x-api-key'. ¡VERIFICAR!
        [API_KEY_HEADER_NAME]: YOUCAM_API_KEY, 
      }
    });
    
    if (!response.ok) {
        // Intenta obtener un mensaje de error detallado de la API
        const errorData = await response.json().catch(() => ({ message: response.statusText || 'Error desconocido' }));
        console.error(`[ERROR API] Estado: ${response.status}`, errorData);
        throw new Error(`Error en la API: ${response.status} - ${errorData.message || 'Error desconocido'}`);
    }
    
    const result = await response.json();
    console.log("[DEBUG] Respuesta de la API recibida. ¡Busca la URL de la imagen!", result);

    // *************************************************************************
    // PASO 4: EXTRAER LA URL DE LA IMAGEN PROCESADA
    // **ESTA LÍNEA DEBE SER AJUSTADA MANUALMENTE SEGÚN LA RESPUESTA JSON DE LA API.**
    // *************************************************************************
    
    // Dejo la estructura más común como fallback, ajusta esto si el JSON es diferente:
    const processedImageURL = result.data?.processed_image_url || result.image_url || null; 

    if (processedImageURL) {
        photo.processedUrl = processedImageURL;
        photo.isProcessed = true;
        cameraStatus.value = `¡Foto ${photo.id} procesada con éxito (Cabello ${HAIR_COLOR})!`;
    } else {
        throw new Error("La API respondió OK (200), pero no se encontró la URL de la imagen procesada. Revisa el log '[DEBUG] Respuesta de la API...' en la consola y ajusta la variable 'processedImageURL'.");
    }
    
  } catch (err: any) {
    console.error("[ERROR] Fallo en la llamada Fetch:", err);
    error.value = `Fallo al procesar foto ${photo.id}. Error: ${err.message || 'Desconocido'}. Revisa la consola.`;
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
    <h2 class="text-3xl font-extrabold mb-6 text-center text-indigo-800">YouCam AI Hair Color (¡Real!)</h2>
    
    <!-- Sección de la Cámara --><div class="mb-6 border-b pb-6 border-gray-100">
      <div class="video-preview border-4 border-indigo-500 rounded-lg overflow-hidden mb-4 bg-black shadow-lg">
        <!-- FIX: La clase se mueve aquí para resolver la advertencia de Vue --><div class="w-full h-auto">
          <Camera 
            ref="cameraRef" 
            :resolution="{ width: 640, height: 480 }" 
            autoplay 
            playsinline
            @error="(err: any) => { error = err.message; cameraStatus = 'Error al iniciar la cámara.' }"
            @started="cameraStatus = 'Cámara lista. ¡A capturar!'"
          />
        </div>
      </div>

      <!-- Botón de acción y estado --><div class="flex justify-center flex-col items-center">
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

    <!-- Sección de Fotos Capturadas (Historial / Carpeta) --><section v-if="capturedPhotos.length > 0" class="mt-8 pt-6">
        <h3 class="text-xl font-bold mb-4 text-indigo-700">Galería de Pruebas ({{ capturedPhotos.length }})</h3>
        
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div 
                v-for="photo in capturedPhotos" 
                :key="photo.id" 
                class="photo-card p-3 border border-gray-200 rounded-xl shadow-lg bg-gray-50 flex flex-col transition hover:shadow-xl"
            >
                <p class="text-center text-sm font-medium mb-2 text-gray-700">Foto Original ({{ photo.id }})</p>
                <!-- IMAGEN ORIGINAL --><img :src="photo.url" :alt="`Foto original ${photo.id}`" class="w-full h-auto rounded-lg mb-4 object-cover aspect-square border-2 border-indigo-300" />
                
                <p class="text-center text-sm font-medium mb-2 text-gray-700">Resultado YouCam</p>
                <!-- IMAGEN PROCESADA --><div class="relative w-full aspect-square mb-4">
                  <img v-if="photo.isProcessed && photo.processedUrl" :src="photo.processedUrl" :alt="`Foto procesada ${photo.id}`" class="w-full h-full rounded-lg object-cover border-2 border-pink-500" />
                  <div v-else class="w-full h-full bg-gray-200 rounded-lg flex items-center justify-center text-center text-gray-500 text-sm border-2 border-dashed border-gray-400">
                      {{ photo.isSending ? 'Procesando...' : 'Esperando procesamiento...' }}
                  </div>

                  <!-- Indicador de Carga --><div v-if="photo.isSending" class="absolute inset-0 bg-white/70 flex items-center justify-center rounded-lg">
                      <svg class="animate-spin h-8 w-8 text-pink-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                  </div>
                </div>


                <button 
                    @click="sendPhotoToApi(photo)"
                    :disabled="photo.isSending"
                    class="mt-auto text-sm bg-pink-600 hover:bg-pink-700 text-white font-bold py-2 px-3 rounded-full transition disabled:opacity-50 disabled:cursor-wait shadow-md hover:shadow-lg"
                >
                    {{ photo.isProcessed ? '✅ Reprocesar' : `✨ Teñir Cabello (${HAIR_COLOR})` }}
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