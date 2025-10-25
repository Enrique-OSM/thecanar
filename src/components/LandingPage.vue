<template>
  <div>
    <header class="header">
      <div class="header__logo">DECAANAR</div>
      <nav class="header__nav">
        <a href="#simulador">Simulador</a>
        <a href="#producto">Producto</a>
        <a href="#comprar">Comprar</a>
      </nav>
      <div class="header__cart" @click="openCart">
        <svg
          class="header__cart-icon"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          style="width: 24px; height: 24px; color: white"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"
          />
        </svg>
        <div class="header__cart-badge">1</div>
      </div>
    </header>

    <main>
      <section class="hero" id="home">
        <h1 class="hero__title">
          La Revolución Científica para la Restauración Capilar Auténtica
        </h1>
        <p class="hero__subtitle">
          Descubre el potencial de tu color natural con tecnología peptídica
          avanzada
        </p>
        <a href="#simulador" class="hero__cta">Iniciar mi Transformación</a>
      </section>

      <section class="section" id="simulador">
        <h2 class="section__title">Visualice su Potencial Capilar</h2>
        <div class="simulator__container">
          <div class="simulator__panel">
            <div class="simulator__image-preview" id="image-preview">
              <img
                v-if="uploadedImageURL"
                :src="uploadedImageURL"
                alt="Vista previa de la imagen"
              />
              <p v-else>Su foto aparecerá aquí</p>
            </div>
            <div class="simulator__actions">
              <input
                type="file"
                ref="uploadInputRef"
                @change="onFileChange"
                hidden
                accept="image/*"
              />
              <button class="btn btn-primary" @click="triggerUpload">
                📷 Cargar Foto
              </button>
              <button
                class="btn btn-secondary"
                @click="generateTransformation"
              >
                Generar mi Transformación
              </button>
            </div>
          </div>

          <div class="simulator__visualization" id="visualization-panel">
            <div v-if="processingState === 'idle'">
              <h3 class="simulator__visualization-title">
                Visualice su Transformación
              </h3>
              <p>
                Cargue una foto y presione 'Generar' para ver cómo lucirá su
                cabello.
              </p>
            </div>
            <div v-else-if="processingState === 'processing'">
              <h3 class="simulator__visualization-title">
                Creando su Transformación...
              </h3>
              <p>Analizando su fotografía...</p>
              <p style="margin-top: 1rem; font-size: 13px">
                ⚡ Aproximadamente 10 segundos
              </p>
            </div>
            <div v-else-if="processingState === 'done'">
              <h3 class="simulator__visualization-title">
                Su Transformación Capilar ✨
              </h3>
              <div class="comparison-slider">
                <img
                  :src="uploadedImageURL"
                  alt="Antes"
                  class="before-image"
                />
                <img
                  :src="uploadedImageURL"
                  alt="Después"
                  class="after-image"
                  style="filter: grayscale(100%) brightness(1.2)"
                />
                <div class="slider-line"></div>
              </div>
              <p
                style="
                  margin-top: 1rem;
                  font-size: 13px;
                  color: var(--color-gris-topo);
                "
              >
                Deslice para comparar
              </p>
            </div>
          </div>
        </div>
      </section>

      <section class="section" id="producto">
        <div class="product__container">
          <div class="product__image-container">
            <img
              src="https://via.placeholder.com/500x667.png?text=DECAANAR+Product"
              alt="Botella de producto DECAANAR"
              class="product__image"
            />
          </div>
          <div class="product__info">
            <h2 class="product__info-name">DECAANAR</h2>
            <p class="product__info-subtitle">
              Suero Peptídico para Restauración Capilar
            </p>
            <p class="product__info-price">$1,699 MXN</p>
            <p class="product__info-description">
              La ciencia de la juventud capilar al alcance de su mano.
              Formulación peptídica avanzada que actúa sobre las causas raíz del
              encanecimiento.
            </p>
            <a href="#comprar" class="product__info-cta"
              >Reservar mi Tratamiento</a
            >
          </div>
        </div>
      </section>

      <section class="section" id="comprar">
        <h2 class="section__title">Complete su Reserva</h2>
        <div class="checkout__container">
          <div class="checkout__form">
            <h3>Información de Contacto</h3>
            <div class="form-group">
              <label for="email">Email</label>
              <input type="email" id="email" placeholder="su.email@ejemplo.com" />
            </div>
            <div class="form-group">
              <label for="phone">Teléfono</label>
              <input type="tel" id="phone" placeholder="+52 XXX XXX XXXX" />
            </div>
            <h3 style="margin-top: 40px">Dirección de Envío</h3>
            <div class="form-group">
              <label for="address">Calle y número</label>
              <input type="text" id="address" placeholder="Calle y número" />
            </div>
            <button
              class="checkout__submit"
              @click.prevent="showConfirmationModal"
            >
              Confirmar Reserva (Simulación)
            </button>
          </div>
          <div class="checkout__summary">
            <h4 class="checkout__summary-title">Resumen del Pedido</h4>
            <div class="checkout__summary-item">
              <img
                src="https://via.placeholder.com/80x80.png?text=DECAANAR"
                alt="Producto DECAANAR"
                class="checkout__summary-item-img"
              />
              <div>
                <p><strong>DECAANAR</strong></p>
                <p>Suero Peptídico 30ml</p>
              </div>
            </div>
            <div class="checkout__summary-total">
              <span>Total</span>
              <span>$2,850.00</span>
            </div>
          </div>
        </div>
      </section>
    </main>

    <footer class="footer">
      <div class="footer__container">
        <div class="footer__brand">
          <div class="footer__brand-logo">DECAANAR</div>
          <p class="footer__brand-tagline">
            La revolución científica en restauración capilar
          </p>
        </div>
        <div class="footer__links">
          <h5 class="footer__links-title">Información</h5>
          <ul>
            <li><a href="#">Política de privacidad</a></li>
            <li><a href="#">Términos y condiciones</a></li>
            <li><a href="#">Preguntas frecuentes</a></li>
            <li><a href="#">Contacto</a></li>
          </ul>
        </div>
        <div class="footer__newsletter">
          <h5 class="footer__newsletter-title">Manténgase Informado</h5>
          <form class="footer__newsletter-form">
            <input
              type="email"
              class="footer__newsletter-input"
              placeholder="Su email"
            />
            <button type="submit" class="footer__newsletter-button">
              Suscribir
            </button>
          </form>
        </div>
      </div>
      <div class="footer__bottom-bar">
        <span>© 2025 DECAANAR. Todos los derechos reservados.</span>
        <div></div>
      </div>
    </footer>

    <div class="cart-panel" :class="{ open: isCartOpen }">
      <div class="cart-panel__header">
        <h5 class="cart-panel__header-title">Su Carrito</h5>
        <span class="cart-panel__close" @click="closeCart">&times;</span>
      </div>
      <div class="cart-panel__body">
        <div class="checkout__summary-item">
          <img
            src="https://via.placeholder.com/80x80.png?text=DECAANAR"
            alt="Producto DECAANAR"
            class="checkout__summary-item-img"
          />
          <div>
            <p><strong>DECAANAR</strong></p>
            <p>Suero Peptídico 30ml</p>
            <p>$2,850.00</p>
          </div>
        </div>
      </div>
      <div class="cart-panel__footer">
        <div class="checkout__summary-total">
          <span>Subtotal</span>
          <span>$2,850.00</span>
        </div>
        <a
          href="#comprar"
          class="btn btn-primary"
          @click="closeCart"
          style="margin-top: 1rem; text-decoration: none"
          >Proceder al Checkout</a
        >
      </div>
    </div>

    <div
      class="modal-overlay"
      :class="{ open: isModalOpen }"
      @click.self="closeConfirmationModal"
    >
      <div class="modal">
        <h2 class="modal__title">¡Reserva Confirmada!</h2>
        <p>
          Este es un checkout de demostración. En la versión real, recibirá un
          email de confirmación.
        </p>
        <button class="btn btn-primary modal__close" @click="closeConfirmationModal">
          Volver al Inicio
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';

// --- Estado Reactivo ---
// Estas variables reemplazan la necesidad de consultar el DOM.
// Son la "única fuente de verdad".

// Controla la visibilidad del panel del carrito
const isCartOpen = ref(false);

// Controla la visibilidad del modal de confirmación
const isModalOpen = ref(false);

// Almacena la URL de la imagen que el usuario sube
const uploadedImageURL = ref('');

// Controla el estado del simulador ('idle', 'processing', 'done')
const processingState = ref('idle');

// Una referencia directa al elemento <input type="file">
const uploadInputRef = ref(null);

// --- Métodos ---
// Estas funciones modifican el estado reactivo.

const openCart = () => {
  isCartOpen.value = true;
};

const closeCart = () => {
  isCartOpen.value = false;
};

const showConfirmationModal = () => {
  isModalOpen.value = true;
};

const closeConfirmationModal = () => {
  isModalOpen.value = false;
};

// Dispara el clic en el input de archivo oculto
const triggerUpload = () => {
  uploadInputRef.value.click();
};

// Se ejecuta cuando el usuario selecciona un archivo
const onFileChange = (e) => {
  const file = e.target.files[0];
  if (file) {
    // Si ya había una imagen, revocamos la URL vieja para liberar memoria
    if (uploadedImageURL.value) {
      URL.revokeObjectURL(uploadedImageURL.value);
    }
    // Creamos una URL local para la imagen y la guardamos
    uploadedImageURL.value = URL.createObjectURL(file);
    // Reseteamos el estado del simulador
    processingState.value = 'idle';
  }
};

// Se ejecuta al presionar "Generar Transformación"
const generateTransformation = () => {
  if (!uploadedImageURL.value) {
    alert('Por favor, cargue una imagen primero.');
    return;
  }

  // Cambiamos al estado de "procesando"
  processingState.value = 'processing';

  // Simulamos una llamada a API de 2 segundos
  setTimeout(() => {
    // Cambiamos al estado de "terminado"
    processingState.value = 'done';
  }, 2000);
};
</script>

<style>
/* Nota: Estos estilos NO son 'scoped' (encapsulados) a propósito.
  El HTML original usa selectores globales como :root, html, y body.
  Para que el componente funcione exactamente igual que el HTML, los estilos
  deben ser globales. 
  
  En una aplicación de Vue real, estos estilos (especialmente las variables 
  de :root y los estilos de 'body' y '*') deberían ir en un archivo CSS 
  principal, como 'src/assets/main.css', e importarse en 'main.js'.
  Pero para este ejemplo, pegarlos aquí funciona perfectamente.
*/
:root {
  --color-negro-profundo: #1a1a1a;
  --color-beige-marfil: #f5f3ef;
  --color-dorado-champagne: #c5a572;
  --color-blanco-calido: #fafaf8;
  --color-gris-topo: #8b8680;
  --color-texto-principal: #2a2a2a;
  --font-primaria: 'Playfair Display', serif;
  --font-secundaria: 'Inter', sans-serif;
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html {
  scroll-behavior: smooth;
}

body {
  font-family: var(--font-secundaria);
  background-color: var(--color-blanco-calido);
  color: var(--color-texto-principal);
}

/* Header */
.header {
  position: sticky;
  top: 0;
  left: 0;
  width: 100%;
  height: 80px;
  background: linear-gradient(to right, #1a1a1a, #2a2a2a);
  color: var(--color-beige-marfil);
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 40px;
  z-index: 100;
}

.header__logo {
  font-family: var(--font-primaria);
  font-size: 24px;
  font-weight: 700;
}

.header__nav a {
  color: var(--color-beige-marfil);
  text-decoration: none;
  margin: 0 15px;
  font-size: 16px;
}

.header__cart {
  position: relative;
  cursor: pointer;
}

.header__cart-icon {
  width: 24px;
  height: 24px;
}

.header__cart-badge {
  position: absolute;
  top: -8px;
  right: -8px;
  width: 20px;
  height: 20px;
  background-color: var(--color-dorado-champagne);
  color: var(--color-negro-profundo);
  border-radius: 50%;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 12px;
  font-weight: 700;
}

/* Hero Section */
.hero {
  height: 100vh;
  background-image: linear-gradient(
      rgba(26, 26, 26, 0.4),
      rgba(26, 26, 26, 0.4)
    ),
    url('https://source.unsplash.com/random/1920x1080/?healthy-hair');
  background-size: cover;
  background-position: center;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  text-align: center;
  color: var(--color-beige-marfil);
  padding: 0 20px;
}

.hero__title {
  font-family: var(--font-primaria);
  font-size: 56px;
  font-weight: 700;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.5);
  animation: fadeInDown 0.8s;
}

.hero__subtitle {
  font-family: var(--font-secundaria);
  font-size: 24px;
  font-weight: 600;
  opacity: 0.9;
  margin-top: 20px;
  animation: fadeIn 1.1s;
}

.hero__cta {
  background-color: var(--color-dorado-champagne);
  color: var(--color-negro-profundo);
  padding: 20px 50px;
  border: none;
  border-radius: 4px;
  font-size: 16px;
  font-weight: 600;
  text-transform: uppercase;
  margin-top: 40px;
  cursor: pointer;
  transition: all 0.3s ease;
  animation: fadeInUp 1.4s;
  text-decoration: none;
}

.hero__cta:hover {
  background-color: #b38e5a;
  transform: scale(1.02);
}

/* General Section Styling */
.section {
  padding: 120px 40px;
}

.section__title {
  font-family: var(--font-primaria);
  font-size: 42px;
  font-weight: 600;
  color: var(--color-negro-profundo);
  text-align: center;
  margin-bottom: 60px;
}

/* Simulator Section */
#simulador {
  background-color: var(--color-beige-marfil);
}

.simulator__container {
  display: grid;
  grid-template-columns: 40% 60%;
  gap: 60px;
  max-width: 1400px;
  margin: 0 auto;
}

.simulator__panel {
  background: var(--color-blanco-calido);
  border: 1px solid #e8e8e8;
  border-radius: 8px;
  padding: 40px;
  box-shadow: 0 2px 20px rgba(0, 0, 0, 0.05);
}

.simulator__panel-title {
  font-family: var(--font-primaria);
  font-size: 28px;
  margin-bottom: 32px;
}

.simulator__image-preview {
  width: 100%;
  aspect-ratio: 4/3;
  border: 2px solid var(--color-dorado-champagne);
  border-radius: 8px;
  background: #ffffff;
  display: flex;
  justify-content: center;
  align-items: center;
  flex-direction: column;
  color: var(--color-gris-topo);
  position: relative;
  overflow: hidden; /* Añadido para contener la imagen */
}

.simulator__image-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 6px;
}

.simulator__actions {
  margin-top: 1rem;
}

.btn {
  width: 100%;
  height: 52px;
  border-radius: 6px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  margin-bottom: 12px;
  display: inline-flex;
  justify-content: center;
  align-items: center;
}

.btn-primary {
  background: var(--color-dorado-champagne);
  color: var(--color-negro-profundo);
  border: none;
}

.btn-secondary {
  background: transparent;
  border: 2px solid var(--color-dorado-champagne);
  color: var(--color-dorado-champagne);
}

.simulator__visualization {
  background: #ffffff;
  border-radius: 8px;
  padding: 60px 40px;
  min-height: 600px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  text-align: center;
}

.simulator__visualization-title {
  font-family: var(--font-primaria);
  font-size: 28px;
  margin: 32px 0 16px;
}

.comparison-slider {
  width: 100%;
  max-width: 500px;
  position: relative;
  overflow: hidden;
  border-radius: 8px;
}
.comparison-slider img {
  width: 100%;
  height: auto;
  display: block;
}
.comparison-slider .after-image {
  position: absolute;
  top: 0;
  left: 0;
  width: 50%; /* Esto simula el "antes/después" estáticamente */
  height: 100%;
  object-fit: cover;
  object-position: left;
  clip-path: inset(
    0 50% 0 0
  ); /* Una forma más robusta de mostrar la mitad */
}
.comparison-slider .before-image {
  object-fit: cover;
}
.comparison-slider .slider-line {
  position: absolute;
  top: 0;
  left: 50%;
  width: 4px;
  height: 100%;
  background: var(--color-dorado-champagne);
  cursor: ew-resize;
}

/* Product Section */
#producto {
  background-color: var(--color-negro-profundo);
  color: var(--color-beige-marfil);
}

#producto .section__title {
  color: var(--color-beige-marfil);
}

.product__container {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 60px;
  align-items: center;
  max-width: 1200px;
  margin: 0 auto;
}

.product__image-container {
  text-align: center;
}

.product__image {
  max-width: 100%;
  height: auto;
}

.product__info-name {
  font-family: var(--font-primaria);
  font-size: 48px;
  font-weight: 700;
}

.product__info-subtitle {
  font-size: 18px;
  color: var(--color-gris-topo);
  margin-bottom: 32px;
}

.product__info-price {
  font-family: var(--font-primaria);
  font-size: 42px;
  color: var(--color-dorado-champagne);
  margin-bottom: 40px;
}

.product__info-description {
  font-size: 16px;
  line-height: 1.7;
  margin-bottom: 40px;
}

.product__info-cta {
  background-color: var(--color-dorado-champagne);
  color: var(--color-negro-profundo);
  padding: 20px 40px;
  border: none;
  border-radius: 6px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
}

/* Checkout Section */
#comprar {
  background-color: var(--color-beige-marfil);
}

.checkout__container {
  display: grid;
  grid-template-columns: 60% 40%;
  gap: 40px;
  max-width: 1200px;
  margin: 0 auto;
}

.checkout__form {
  background-color: var(--color-blanco-calido);
  padding: 40px;
  border-radius: 8px;
  box-shadow: 0 2px 20px rgba(0, 0, 0, 0.06);
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  font-weight: 600;
}

.form-group input {
  width: 100%;
  height: 48px;
  padding: 0 16px;
  border: 1px solid #e8e8e8;
  border-radius: 6px;
  font-size: 15px;
}

.checkout__summary {
  background-color: var(--color-blanco-calido);
  padding: 32px;
  border-radius: 8px;
  box-shadow: 0 2px 20px rgba(0, 0, 0, 0.06);
  position: sticky;
  top: 100px;
}

.checkout__summary-title {
  font-size: 20px;
  font-weight: 600;
  margin-bottom: 24px;
}

.checkout__summary-item {
  display: flex;
  gap: 16px;
  padding-bottom: 24px;
  border-bottom: 1px solid #e8e8e8;
}

.checkout__summary-item-img {
  width: 80px;
  height: 80px;
  object-fit: cover;
  border-radius: 6px;
}

.checkout__summary-total {
  margin-top: 24px;
  padding-top: 16px;
  border-top: 2px solid #e8e8e8;
  display: flex;
  justify-content: space-between;
  font-size: 20px;
  font-weight: 700;
}

.checkout__submit {
  width: 100%;
  height: 60px;
  background: var(--color-negro-profundo);
  color: var(--color-beige-marfil);
  font-size: 16px;
  font-weight: 700;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  margin-top: 32px;
}

/* Footer */
.footer {
  background-color: var(--color-negro-profundo);
  color: var(--color-beige-marfil);
  padding: 60px 40px 40px;
}

.footer__container {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 40px;
  max-width: 1200px;
  margin: 0 auto;
  margin-bottom: 48px;
}

.footer__brand-logo {
  font-family: var(--font-primaria);
  font-size: 28px;
  font-weight: 700;
  margin-bottom: 16px;
}

.footer__brand-tagline {
  font-size: 14px;
  color: var(--color-gris-topo);
  line-height: 1.6;
}

.footer__links-title,
.footer__newsletter-title {
  font-size: 16px;
  font-weight: 600;
  margin-bottom: 16px;
}

.footer__links ul {
  list-style: none;
}

.footer__links a {
  color: var(--color-gris-topo);
  text-decoration: none;
  line-height: 2;
  font-size: 14px;
}

.footer__newsletter-form {
  display: flex;
  gap: 8px;
}

.footer__newsletter-input {
  flex-grow: 1;
  height: 44px;
  background: rgba(245, 243, 239, 0.1);
  border: 1px solid rgba(245, 243, 239, 0.2);
  color: var(--color-beige-marfil);
  padding: 0 16px;
  border-radius: 4px;
}

.footer__newsletter-button {
  height: 44px;
  padding: 0 24px;
  background: var(--color-dorado-champagne);
  color: var(--color-negro-profundo);
  border: none;
  border-radius: 4px;
  font-weight: 600;
}

.footer__bottom-bar {
  padding-top: 24px;
  border-top: 1px solid rgba(245, 243, 239, 0.1);
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
  color: var(--color-gris-topo);
}

/* Cart Panel */
.cart-panel {
  position: fixed;
  top: 0;
  right: -100%; /* Estado inicial (oculto) */
  width: 420px;
  max-width: 100%;
  height: 100vh;
  background: #ffffff;
  box-shadow: -4px 0 24px rgba(0, 0, 0, 0.15);
  z-index: 1000;
  transition: right 0.3s ease; /* Animación de deslizamiento */
  display: flex;
  flex-direction: column;
}

.cart-panel.open {
  right: 0; /* Estado final (visible) */
}

.cart-panel__header {
  height: 80px;
  padding: 0 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid #e8e8e8;
}

.cart-panel__header-title {
  font-size: 18px;
  font-weight: 600;
}

.cart-panel__close {
  cursor: pointer;
  font-size: 24px;
}

.cart-panel__body {
  padding: 24px;
  overflow-y: auto;
  flex-grow: 1;
}

.cart-panel__footer {
  height: 180px;
  padding: 24px;
  background: var(--color-beige-marfil);
  border-top: 1px solid #e8e8e8;
}

/* Modal */
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(26, 26, 26, 0.8);
  z-index: 2000;
  backdrop-filter: blur(4px);
  display: none; /* Oculto por defecto */
  justify-content: center;
  align-items: center;
}
.modal-overlay.open {
  display: flex; /* Visible cuando tiene la clase .open */
}
.modal {
  width: 500px;
  max-width: 90vw;
  background: #ffffff;
  border-radius: 12px;
  padding: 48px;
  text-align: center;
  animation: scale-in 0.3s ease;
}
.modal__title {
  font-family: var(--font-primaria);
  font-size: 32px;
  margin: 24px 0 16px;
}
.modal__close {
  width: 100%;
  margin-top: 1rem;
}

/* Animations */
@keyframes fadeIn {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}
@keyframes fadeInDown {
  from {
    opacity: 0;
    transform: translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
@keyframes scale-in {
  from {
    transform: scale(0.9);
    opacity: 0;
  }
  to {
    transform: scale(1);
    opacity: 1;
  }
}

/* Responsive */
@media (max-width: 768px) {
  .header {
    height: 70px;
    padding: 0 20px;
  }
  .hero__title {
    font-size: 32px;
  }
  .hero__subtitle {
    font-size: 18px;
  }
  .section {
    padding: 80px 20px;
  }
  .section__title {
    font-size: 28px;
  }
  .simulator__container {
    grid-template-columns: 1fr;
  }
  .product__container {
    grid-template-columns: 1fr;
  }
  .checkout__container {
    grid-template-columns: 1fr;
  }
  .footer__container {
    grid-template-columns: 1fr;
    text-align: center;
  }
  .footer__newsletter-form {
    justify-content: center;
  }
  .footer__bottom-bar {
    flex-direction: column;
    gap: 16px;
  }
}
</style>