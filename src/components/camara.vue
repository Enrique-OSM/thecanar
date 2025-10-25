<script setup lang="ts">
import Camera from 'simple-vue-camera';
import { ref, onBeforeUnmount } from 'vue';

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
// ** BLOQUE DE CONFIGURACIÓN CRÍTICO DE LA API **
// ***************************************************************

// 1. Endpoints basados en el análisis del flujo de la API:
const FILE_ENDPOINT = "/api/s2s/v1.1/file/hair-color"; // Paso 1: Obtener URL de carga y file_id
const TASK_ENDPOINT = "/api/s2s/v1.0/task/hair-color"; // Paso 3: Ejecutar tarea
const HAIR_COLOR = 'blue'; 
const POLLING_INTERVAL = 2000; // 2 segundos de espera entre sondeos

// 2. Cabeceras de Autenticación: Usamos el header 'x-api-key'.
const API_KEY_HEADER_NAME = "x-api-key"; 


// ---------------------------------------------------------------------
// FUNCIÓN AUXILIAR: Convierte Blob a Base64 (Promesa asíncrona)
// (Mantenemos por consistencia, aunque no la usamos en el flujo de PUT)
// ---------------------------------------------------------------------
const blobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = reject;
        reader.onloadend = () => {
            const base64String = reader.result;
            if (typeof base64String === 'string') {
                const parts = base64String.split(',');
                if (parts.length > 1) {
                    const pureBase64 = parts[1]!; 
                    resolve(pureBase64); 
                } else {
                    reject(new Error("Error de formato Base64: No se encontró el separador de datos."));
                }
            } else {
                reject(new Error("Error al leer el Blob de la imagen. El resultado no es una cadena."));
            }
        };
        reader.readAsDataURL(blob);
    });
};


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
    const blob = await (cameraRef.value.snapshot as any)({
      width: 640, 
      height: 480, 
      type: 'image/jpeg', // Usar JPEG para reducir el tamaño del archivo de subida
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


// ---------------------------------------------------------------------
// ORQUESTADOR DE TAREAS MULTI-PASO
// ---------------------------------------------------------------------

/**
 * PASO 1: Llama a /file/hair-color para obtener la URL de subida y el file_id.
 * @param photo - El objeto de la foto capturada.
 * @returns Un objeto con file_id y upload_url.
 */
const step1_getUploadUrlAndFileId = async (photo: CapturedPhoto) => {
    // Payload requerido para el paso 1 (tipo de imagen y tamaño)
    const payload = {
        request_id: Math.floor(Math.random() * 1000000), 
        // *** FIX: Encapsulamos la metadata del archivo en un array 'files' ***
        files: [ 
            {
                // *** FIX CRÍTICO: Cambiamos 'file_type' a 'content_type' ***
                content_type: "image/jpeg", 
                file_size: photo.blob.size,
                file_name: `image_${photo.id}.jpeg`
            }
        ]
    };

    const response = await fetch(FILE_ENDPOINT, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            [API_KEY_HEADER_NAME]: YOUCAM_API_KEY,
        },
        body: JSON.stringify(payload),
    });

    if (!response.ok) {
        // Mejor manejo de errores:
        const errorText = await response.text();
        let errorMessage = response.statusText;
        
        try {
             // 1. Intenta parsear JSON
             const errorJson = JSON.parse(errorText);
             errorMessage = errorJson.message || errorJson.error || errorJson.statusText || JSON.stringify(errorJson);
        } catch (e) {
             // 2. Si falla, usa el texto de la respuesta para obtener un fragmento útil
             errorMessage = errorText.substring(0, 100); 
        }
        
        throw new Error(`Paso 1 (Get URL) falló: ${response.status} - ${errorMessage}`);
    }

    const result = await response.json();
    console.log("[DEBUG] Paso 1: URL de subida y File ID obtenidos.", result);
    
    // **Ajustar la extracción según la documentación de YouCam:**
    // La respuesta debería devolver un array 'files' o un objeto 'data'
    // Asumimos que la API devuelve los datos del archivo en result.files[0] o result.data.files[0]
    const fileResult = result.files?.[0] || result.data?.files?.[0];

    const fileId = fileResult?.file_id; 
    const uploadUrl = fileResult?.upload_url;

    if (!fileId || !uploadUrl) {
         throw new Error("Paso 1: La API no devolvió file_id o upload_url en la estructura esperada (files[0]).");
    }

    return { fileId, uploadUrl };
};

/**
 * PASO 2: Sube el Blob de la imagen a la URL pre-firmada obtenida en el Paso 1 (usando PUT).
 * @param uploadUrl - URL pre-firmada para subir el archivo.
 * @param blob - El objeto Blob de la imagen.
 */
const step2_uploadFile = async (uploadUrl: string, blob: Blob) => {
    // NOTA: Usamos el BLOB directamente como cuerpo para PUT. 
    // No se necesita JSON o FormData.
    const response = await fetch(uploadUrl, {
        method: 'PUT',
        headers: {
            // Se debe establecer el tipo de contenido que se está subiendo.
            'Content-Type': 'image/jpeg', 
            // NO SE ENVÍAN cabeceras de API Key aquí (la URL está pre-firmada)
        },
        body: blob,
    });

    // En muchas APIs de carga, una respuesta 200 o 204 indica éxito.
    if (response.status !== 200 && response.status !== 204) {
        // La URL de subida puede devolver texto simple o un error XML/JSON
        const errorText = await response.text(); 
        throw new Error(`Paso 2 (Subida) falló: ${response.status}. Mensaje: ${errorText.substring(0, 100)}...`);
    }
    console.log("[DEBUG] Paso 2: Archivo subido exitosamente a la URL pre-firmada.");
};

/**
 * PASO 3: Ejecuta la tarea de cambio de color usando el file_id.
 * @param fileId - El ID del archivo subido.
 * @returns El task_id para el sondeo.
 */
const step3_runTask = async (fileId: string) => {
    // Payload requerido para la ejecución de la tarea (Task API)
    const payload = {
        request_id: Math.floor(Math.random() * 1000000), // request_id aleatorio
        payload: {
            file_sets: {
                src_ids: [fileId] // El file_id del archivo subido
            },
            actions: [
                {
                    id: 0, // ID de acción genérico
                    params: {
                        hair_color: HAIR_COLOR 
                    }
                }
            ]
        }
    };

    const response = await fetch(TASK_ENDPOINT, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            [API_KEY_HEADER_NAME]: YOUCAM_API_KEY,
        },
        body: JSON.stringify(payload),
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: response.statusText }));
        throw new Error(`Paso 3 (Ejecutar Tarea) falló: ${response.status} - ${errorData.message}`);
    }

    const result = await response.json();
    console.log("[DEBUG] Paso 3: Tarea iniciada. Task ID:", result.task_id);
    
    // **Ajustar la extracción según la documentación de YouCam:**
    const taskId = result.task_id || result.data?.task_id; 
    
    if (!taskId) {
         throw new Error("Paso 3: La API no devolvió un task_id.");
    }
    
    return taskId;
};

/**
 * PASO 4: Sondea (polling) el estado de la tarea hasta que termine.
 * @param taskId - El ID de la tarea a sondear.
 * @returns La URL de la imagen procesada.
 */
const step4_pollStatus = async (taskId: string): Promise<string> => {
    cameraStatus.value = `Sondeando estado de la tarea (${taskId})...`;
    
    const statusUrl = `${TASK_ENDPOINT}?task_id=${taskId}`;
    
    // Función recursiva para el sondeo
    const checkStatus = async (): Promise<string> => {
        const response = await fetch(statusUrl, {
            method: 'GET',
            headers: {
                [API_KEY_HEADER_NAME]: YOUCAM_API_KEY,
            }
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({ message: response.statusText }));
            throw new Error(`Paso 4 (Sondeo) falló: ${response.status} - ${errorData.message}`);
        }

        const result = await response.json();
        const status = result.status || result.data?.status;
        console.log(`[DEBUG] Paso 4: Estado actual: ${status}`);

        if (status === 'FINISHED') {
            // **AJUSTAR EXTRACCIÓN:** Esto es CRÍTICO, debes confirmar la ruta a la URL final
            const processedUrl = result.file_url || result.data?.file_url || result.result?.file_url;
            if (!processedUrl) {
                throw new Error("Paso 4: La API no devolvió la URL de la imagen procesada en estado FINISHED.");
            }
            return processedUrl;
        } 
        
        if (status === 'FAILED' || status === 'ERROR') {
            throw new Error(`Paso 4: Tarea fallida. Mensaje: ${result.error_message || 'Desconocido'}`);
        }
        
        // Si el estado es 'PENDING' o 'PROCESSING', esperamos y volvemos a sondear
        cameraStatus.value = `Procesando... Esperando (${status})...`;
        await new Promise(resolve => setTimeout(resolve, POLLING_INTERVAL));
        return checkStatus(); // Llamada recursiva
    };

    return checkStatus();
};


/**
 * Función ORQUESTADORA: Ejecuta el flujo completo de YouCam.
 * @param photo - La foto capturada.
 */
const sendPhotoToApi = async (photo: CapturedPhoto) => {
  if (photo.isSending || !YOUCAM_API_KEY || YOUCAM_API_KEY.length < 10) { 
      if (!YOUCAM_API_KEY) error.value = "ERROR: Clave VITE_SECRET_API_KEY no configurada.";
      return;
  }
  
  photo.isSending = true;
  photo.processedUrl = null;
  photo.isProcessed = false;
  error.value = null; // Limpiar errores

  let fileId = '';
  let taskId = '';

  try {
    // 1. Obtener URL de Carga y File ID
    const { fileId: fid, uploadUrl } = await step1_getUploadUrlAndFileId(photo);
    fileId = fid;
    
    // 2. Subir el Archivo
    await step2_uploadFile(uploadUrl, photo.blob);

    // 3. Ejecutar la Tarea
    taskId = await step3_runTask(fileId);

    // 4. Sondear el Estado y Obtener URL
    const processedUrl = await step4_pollStatus(taskId);

    // Éxito:
    photo.processedUrl = processedUrl;
    photo.isProcessed = true;
    cameraStatus.value = `¡Foto ${photo.id} procesada con éxito! (Cabello ${HAIR_COLOR})`;
    
  } catch (err: any) {
    console.error("[ERROR] Fallo en el flujo de YouCam:", err);
    error.value = `Fallo de procesamiento. Tarea/File ID: ${taskId || fileId}. Error: ${err.message || 'Desconocido'}.`;
    cameraStatus.value = 'Flujo de YouCam fallido.';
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