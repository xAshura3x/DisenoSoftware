<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import AppFooter from '@/components/AppFooter.vue'
import LoadingSpinner from '@/components/LoadingSpinner.vue'
import BotonFeedback from '@/components/BotonFeedback.vue'
import { useAuthStore } from '@/stores/auth.store'

const route = useRoute()
const authStore = useAuthStore()
const nombreUsuario = computed(() => authStore.usuario?.nombre ?? 'Usuario')
const rolUsuario = computed(() =>
  authStore.usuario?.esAdministrador ? 'Administrador' : 'Integrante',
)
const isAuthRoute = computed(
  () => route.path === '/' || route.path === '/login' || route.path === '/registro',
)

onMounted(() => {
  if (!authStore.sesionCargada) {
    void authStore.cargarSesion()
  }
})
</script>

<template>
  <div class="app-layout">
    <AppHeader
      v-if="!isAuthRoute"
      :name="nombreUsuario"
      :role="rolUsuario"
    />

    <div v-if="authStore.mensajeExito" class="success-toast" role="status">
      {{ authStore.mensajeExito }}
      <button
        type="button"
        aria-label="Cerrar mensaje"
        @click="authStore.limpiarMensajeExito()"
      >
        ×
      </button>
    </div>

    <div class="main-body">
      <LoadingSpinner
        v-if="authStore.cerrandoSesion"
        mensaje="Cerrando sesión..."
      />
      <RouterView v-else />
    </div>

    <AppFooter v-if="!isAuthRoute" />
    <BotonFeedback />
  </div>
</template>

<style>
/* Reset base */
body, html, #app {
  margin: 0;
  padding: 0;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background-color: #f8fafc;
  color: #1e293b;
  min-height: 100vh;
}

.app-layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.main-body {
  flex: 1;
  display: flex;
  width: 100%;
}

.app-layout:has(.loading-container) .report-widget {
  display: none;
}

.success-toast {
  position: fixed;
  top: 80px;
  right: 24px;
  z-index: 100;
  display: flex;
  align-items: center;
  gap: 16px;
  max-width: min(360px, calc(100vw - 48px));
  padding: 14px 16px;
  border: 1px solid #99f6e4;
  border-radius: 10px;
  background: #f0fdfa;
  color: #115e59;
  box-shadow: 0 8px 24px rgb(15 23 42 / 12%);
  font-size: 0.9rem;
  font-weight: 600;
}

.success-toast button {
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
  font-size: 1.25rem;
  line-height: 1;
}
</style>
