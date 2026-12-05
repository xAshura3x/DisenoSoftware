<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'
import { guardarRetroalimentacion } from '@/services/retroalimentacion'

const authStore = useAuthStore()
const route = useRoute()
const formularioAbierto = ref(false)
const tipoError = ref('Error o fallo')
const descripcion = ref('')
const calificacion = ref(5)
const enviando = ref(false)
const errorEnvio = ref('')
const bottomOffset = ref(24)
let animationFrame: number | undefined

function ajustarPosicionFooter(): void {
  if (animationFrame !== undefined) {
    cancelAnimationFrame(animationFrame)
  }

  animationFrame = requestAnimationFrame(() => {
    animationFrame = undefined
    const footer = document.querySelector<HTMLElement>('.vibedocs-footer')
    if (!footer) {
      bottomOffset.value = 24
      return
    }

    const espacio = 16
    const footerTop = footer.getBoundingClientRect().top
    bottomOffset.value = Math.max(24, window.innerHeight - footerTop + espacio)
  })
}

onMounted(() => {
  window.addEventListener('scroll', ajustarPosicionFooter, { passive: true })
  window.addEventListener('resize', ajustarPosicionFooter)
  void nextTick(ajustarPosicionFooter)
})

watch(() => route.path, () => {
  void nextTick(ajustarPosicionFooter)
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', ajustarPosicionFooter)
  window.removeEventListener('resize', ajustarPosicionFooter)
  if (animationFrame !== undefined) {
    cancelAnimationFrame(animationFrame)
  }
})

function cerrarFormulario(): void {
  formularioAbierto.value = false
}

async function reportarError(): Promise<void> {
  if (enviando.value) return

  const cuerpo = [
    `Tipo de reporte: ${tipoError.value}`,
    `Contexto: ${descripcion.value.trim()}`,
    `Página: ${window.location.origin}${window.location.pathname}`,
  ].join('\n\n')

  enviando.value = true
  errorEnvio.value = ''
  try {
    await guardarRetroalimentacion({
      calificacion: calificacion.value,
      comentario: cuerpo,
    })
    authStore.establecerMensajeExito('Gracias por compartir tu retroalimentación.')
    descripcion.value = ''
    formularioAbierto.value = false
  } catch (error) {
    errorEnvio.value = error instanceof Error
      ? error.message
      : 'No se pudo enviar la retroalimentación. Inténtalo de nuevo.'
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <div
    class="report-widget"
    :style="{ bottom: `${bottomOffset}px` }"
    @keydown.esc="cerrarFormulario"
  >
    <section
      v-if="formularioAbierto"
      id="report-panel"
      class="report-panel"
      role="dialog"
      aria-labelledby="report-title"
      aria-modal="false"
    >
      <header class="report-panel-header">
        <div>
          <p class="report-eyebrow">Ayúdanos a mejorar</p>
          <h2 id="report-title">Enviar retroalimentación</h2>
        </div>
        <button
          type="button"
          class="close-button"
          aria-label="Cerrar formulario de reporte"
          @click="cerrarFormulario"
        >
          <span aria-hidden="true">×</span>
        </button>
      </header>

      <form class="report-form" @submit.prevent="reportarError">
        <label for="report-type">Tipo de problema</label>
        <select id="report-type" v-model="tipoError">
          <option>Error o fallo</option>
          <option>Problema visual</option>
          <option>Rendimiento</option>
          <option>Otro</option>
        </select>

        <label for="report-rating">Calificación</label>
        <select id="report-rating" v-model.number="calificacion">
          <option :value="5">5 — Excelente</option>
          <option :value="4">4 — Bueno</option>
          <option :value="3">3 — Regular</option>
          <option :value="2">2 — Malo</option>
          <option :value="1">1 — Muy malo</option>
        </select>

        <label for="report-description">Contexto</label>
        <textarea
          id="report-description"
          v-model="descripcion"
          required
          rows="4"
          maxlength="2000"
          placeholder="Describe el error que encontraste..."
        />

        <p v-if="errorEnvio" class="form-error" role="alert">{{ errorEnvio }}</p>
        <button type="submit" class="submit-button" :disabled="enviando">
          {{ enviando ? 'Enviando...' : 'Enviar retroalimentación' }}
        </button>
      </form>
    </section>

    <button
      type="button"
      class="report-trigger"
      :aria-expanded="formularioAbierto"
      aria-controls="report-panel"
      :aria-label="formularioAbierto ? 'Cerrar formulario de retroalimentación' : 'Enviar retroalimentación'"
      title="Enviar retroalimentación"
      @click="formularioAbierto = !formularioAbierto"
    >
      <img src="/reportes.png" alt="" />
    </button>
  </div>
</template>

<style scoped>
.report-widget {
  position: fixed;
  left: 24px;
  bottom: 24px;
  z-index: 110;
  font-family: inherit;
}

.report-trigger {
  display: grid;
  width: 58px;
  height: 58px;
  place-items: center;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: #0d9488;
  box-shadow: 0 6px 18px rgb(15 23 42 / 24%);
  cursor: pointer;
  transition: transform 160ms ease, background-color 160ms ease, box-shadow 160ms ease;
}

.report-trigger:hover {
  transform: translateY(-2px);
  background: #0f766e;
  box-shadow: 0 9px 22px rgb(15 23 42 / 28%);
}

.report-trigger:focus-visible,
.close-button:focus-visible,
.submit-button:focus-visible {
  outline: 3px solid #5eead4;
  outline-offset: 3px;
}

.report-trigger img {
  width: 31px;
  height: 31px;
  object-fit: contain;
  filter: brightness(0) invert(1);
}

.report-panel {
  position: absolute;
  left: 0;
  bottom: 74px;
  width: min(360px, calc(100vw - 32px));
  max-height: min(72vh, 620px);
  overflow-y: auto;
  padding: 20px;
  border: 1px solid #dbe4e8;
  border-radius: 16px;
  background: #fff;
  box-shadow: 0 16px 48px rgb(15 23 42 / 20%);
  box-sizing: border-box;
}

.report-panel-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.report-eyebrow {
  margin: 0 0 4px;
  color: #0f766e;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.report-panel h2 {
  margin: 0;
  color: #0f172a;
  font-size: 1.15rem;
}

.close-button {
  display: grid;
  width: 32px;
  height: 32px;
  flex: 0 0 auto;
  place-items: center;
  border: 0;
  border-radius: 8px;
  background: #f1f5f9;
  color: #475569;
  cursor: pointer;
  font-size: 1.35rem;
  line-height: 1;
}

.report-form {
  display: grid;
  gap: 9px;
}

.report-form label {
  margin-top: 4px;
  color: #334155;
  font-size: 0.82rem;
  font-weight: 650;
}

.report-form label span {
  color: #64748b;
  font-weight: 400;
}

.report-form input,
.report-form select,
.report-form textarea {
  width: 100%;
  box-sizing: border-box;
  border: 1px solid #cbd5e1;
  border-radius: 8px;
  background: #fff;
  color: #0f172a;
  font: inherit;
  font-size: 0.88rem;
}

.report-form input,
.report-form select {
  min-height: 40px;
  padding: 8px 10px;
}

.report-form textarea {
  min-height: 72px;
  padding: 10px;
  resize: vertical;
}

.report-form input:focus,
.report-form select:focus,
.report-form textarea:focus {
  border-color: #0f766e;
  outline: 3px solid rgb(20 184 166 / 18%);
}

.report-form input::placeholder,
.report-form textarea::placeholder {
  color: #94a3b8;
}

.submit-button {
  min-height: 42px;
  border: 0;
  border-radius: 8px;
  background: #0f766e;
  color: #fff;
  cursor: pointer;
  font: inherit;
  font-size: 0.9rem;
  font-weight: 700;
}

.submit-button:hover {
  background: #115e59;
}

.submit-button:disabled {
  cursor: wait;
  opacity: 0.7;
}

.form-error {
  margin: 0;
  color: #b91c1c;
  font-size: 0.82rem;
}

@media (max-width: 480px) {
  .report-widget {
    left: 16px;
    bottom: 16px;
  }

  .report-panel {
    width: calc(100vw - 32px);
    max-height: min(75vh, 620px);
  }
}
</style>
