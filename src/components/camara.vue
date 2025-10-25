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

// ***************************************************************
// ** CONFIGURACIÓN DE AUTENTICACIÓN Y ESTADO DEL TOKEN **
// ***************************************************************

// La API Key permanente ahora es el CLIENT_ID
const YOUCAM_CLIENT_ID = (import.meta.env.VITE_SECRET_API_KEY as string) || ''; 
const accessToken = ref<string | null>(null); // Guardará el token temporal (JWT)

// 1. Endpoints basados en el análisis del flujo de la API (usan el proxy /api):
const FILE_ENDPOINT = "/api/s2s/v1.1/file/hair-color"; // Paso 1: Obtener URL de carga y file_id
const TASK_ENDPOINT = "/api/s2s/v1.0/task/hair-color"; // Paso 3: Ejecutar tarea
const HAIR_COLOR = 'blue'; 
const POLLING_INTERVAL = 2000; // 2 segundos de espera entre sondeos

// 2. Cabecera de Autenticación: Usamos el esquema Authorization: Bearer.
const AUTH_HEADER_NAME = "Authorization"; 
const AUTH_SCHEME = "Bearer "; // Esquema confirmado


// ---------------------------------------------------------------------
// FUNCIÓN AUXILIAR: Convierte Blob a Base64 (Promesa asíncrona)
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
 * @name getAccessToken
 * @description 🚨 CRÍTICO: Esta función DEBE ser implementada en un servidor backend.
 * Simularemos una obtención exitosa para continuar el flujo.
 */
const getAccessToken = async (): Promise<string> => {
    // Si ya tenemos un token (para evitar la re-autenticación)
    if (accessToken.value) {
        return accessToken.value;
    }

    // El proceso real implica:
    // 1. Encriptar client_id + timestamp con Secret Key (RSA X.509).
    // 2. Llamar al endpoint /client/auth con client_id y el token encriptado.
    // 3. Obtener el access_token temporal.

    // *******************************************************************
    // ⚠️ REEMPLAZAR SIMULACIÓN ⚠️
    // Reemplaza esta simulación con una llamada a tu endpoint backend:
    // const response = await fetch('/tu-backend/auth-youcam');
    // const data = await response.json();
    // return data.access_token;
    // *******************************************************************
    
    console.warn("⚠️ Usando Token Simulado: Esta lógica debe ser implementada en el backend.");
    await new Promise(resolve => setTimeout(resolve, 500)); 
    
    // Token ficticio, solo para probar la estructura Bearer en el frontend.
    const dummyToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJyZXF1ZXN0X2lkIjoxMjM0NTY3fQ.Z6sK0J8Q';
    accessToken.value = dummyToken;
    return dummyToken;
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


// ---------------------------------------------------------------------
// ORQUESTRADOR DE TAREAS MULTI-PASO
// ---------------------------------------------------------------------

/**
 * PASO 1: Llama a /file/hair-color para obtener la URL de subida y el file_id.
 * @param photo - El objeto de la foto capturada.
 * @returns Un objeto con file_id y upload_url.
 */
const step1_getUploadUrlAndFileId = async (photo: CapturedPhoto) => {
    // ⚠️ OBTENER EL TOKEN ANTES DE CUALQUIER LLAMADA A LA API
    const token = await getAccessToken();

    // Payload requerido para el paso 1 (tipo de imagen y tamaño)
    const payload = {
        request_id: Math.floor(Math.random() * 1000000), 
        files: [ 
            {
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
            // *** USANDO Authorization: Bearer ***
            [AUTH_HEADER_NAME]: `${AUTH_SCHEME}${token}`, 
        },
        body: JSON.stringify(payload),
    });

    if (!response.ok) {
        const errorText = await response.text();
        let errorMessage = response.statusText;
        
        try {
             const errorJson = JSON.parse(errorText);
             errorMessage = errorJson.message || errorJson.error || errorJson.statusText || JSON.stringify(errorJson);
        } catch (e) {
             errorMessage = errorText.substring(0, 100); 
        }
        
        throw new Error(`Paso 1 (Get URL) falló: ${response.status} - ${errorMessage}`);
    }

    const result = await response.json();
    console.log("[DEBUG] Paso 1: URL de subida y File ID obtenidos.", result);
    
    // **Ajustar la extracción según la documentación de YouCam:**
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
 */
const step2_uploadFile = async (uploadUrl: string, blob: Blob) => {
    const response = await fetch(uploadUrl, {
        method: 'PUT',
        headers: {
            'Content-Type': 'image/jpeg', 
        },
        body: blob,
    });

    if (response.status !== 200 && response.status !== 204) {
        const errorText = await response.text(); 
        throw new Error(`Paso 2 (Subida) falló: ${response.status}. Mensaje: ${errorText.substring(0, 100)}...`);
    }
    console.log("[DEBUG] Paso 2: Archivo subido exitosamente a la URL pre-firmada.");
};

/**
 * PASO 3: Ejecuta la tarea de cambio de color usando el file_id.
 */
const step3_runTask = async (fileId: string) => {
    const token = await getAccessToken(); // Re-autenticación
    
    const payload = {
        request_id: Math.floor(Math.random() * 1000000), 
        payload: {
            file_sets: {
                src_ids: [fileId] 
            },
            actions: [
                {
                    id: 0, 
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
            [AUTH_HEADER_NAME]: `${AUTH_SCHEME}${token}`,
        },
        body: JSON.stringify(payload),
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: response.statusText }));
        throw new Error(`Paso 3 (Ejecutar Tarea) falló: ${response.status} - ${errorData.message}`);
    }

    const result = await response.json();
    console.log("[DEBUG] Paso 3: Tarea iniciada. Task ID:", result.task_id);
    
    const taskId = result.task_id || result.data?.task_id; 
    
    if (!taskId) {
         throw new Error("Paso 3: La API no devolvió un task_id.");
    }
    
    return taskId;
};

/**
 * PASO 4: Sondea (polling) el estado de la tarea hasta que termine.
 */
const step4_pollStatus = async (taskId: string): Promise<string> => {
    cameraStatus.value = `Sondeando estado de la tarea (${taskId})...`;
    const token = await getAccessToken(); // Re-autenticación
    
    const statusUrl = `${TASK_ENDPOINT}?task_id=${taskId}`;
    
    const checkStatus = async (): Promise<string> => {
        const response = await fetch(statusUrl, {
            method: 'GET',
            headers: {
                [AUTH_HEADER_NAME]: `${AUTH_SCHEME}${token}`,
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
            const processedUrl = result.file_url || result.data?.file_url || result.result?.file_url;
            if (!processedUrl) {
                throw new Error("Paso 4: La API no devolvió la URL de la imagen procesada en estado FINISHED.");
            }
            return processedUrl;
        } 
        
        if (status === 'FAILED' || status === 'ERROR') {
            throw new Error(`Paso 4: Tarea fallida. Mensaje: ${result.error_message || 'Desconocido'}`);
        }
        
        cameraStatus.value = `Procesando... Esperando (${status})...`;
        await new Promise(resolve => setTimeout(resolve, POLLING_INTERVAL));
        return checkStatus(); 
    };

    return checkStatus();
};


/**
 * Función ORQUESTADORA: Ejecuta el flujo completo de YouCam.
 */
const sendPhotoToApi = async (photo: CapturedPhoto) => {
  if (photo.isSending || !YOUCAM_CLIENT_ID || YOUCAM_CLIENT_ID.length < 10) { 
      if (!YOUCAM_CLIENT_ID) error.value = "ERROR: La clave CLIENT_ID no está configurada.";
      return;
  }
  
  photo.isSending = true;
  photo.processedUrl = null;
  photo.isProcessed = false;
  error.value = null; 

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