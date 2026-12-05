<script setup lang="ts">
import { onMounted, ref } from 'vue'
import AppSidebar from '@/components/AppSidebar.vue'
import LoadingSpinner from '@/components/LoadingSpinner.vue'
import TablaProyectos from '@/components/dashboard/TablaProyectos.vue'
import {
  avanzarFaseProyectoApi,
  fetchDashboard,
  type ProyectoItem,
} from '@/services/dashboard'

const cargando = ref(true)
const mensajeError = ref('')
const proyectos = ref<ProyectoItem[]>([])
const mensajeExitoAccion = ref('')
const mensajeErrorAccion = ref('')
const faseActualizandoId = ref<string | number | null>(null)

const cargarProyectos = async () => {
  cargando.value = true
  mensajeError.value = ''
  try {
    const data = await fetchDashboard()
    proyectos.value = data.proyectos
  } catch (error) {
    mensajeError.value =
      error instanceof Error ? error.message : 'No se pudieron cargar tus proyectos.'
  } finally {
    cargando.value = false
  }
}

onMounted(cargarProyectos)

async function avanzarFase(idProyecto: string | number): Promise<void> {
  if (faseActualizandoId.value !== null) return
  faseActualizandoId.value = idProyecto
  mensajeExitoAccion.value = ''
  mensajeErrorAccion.value = ''
  try {
    const resultado = await avanzarFaseProyectoApi(idProyecto)
    proyectos.value = proyectos.value.map((proyecto) =>
      String(proyecto.id) === String(resultado.id)
        ? { ...proyecto, faseActual: resultado.faseActual }
        : proyecto,
    )
    mensajeExitoAccion.value = 'La fase del proyecto se actualizó correctamente.'
  } catch (error) {
    mensajeErrorAccion.value =
      error instanceof Error ? error.message : 'No se pudo avanzar la fase del proyecto.'
  } finally {
    faseActualizandoId.value = null
  }
}
</script>

<template>
  <div v-if="cargando" class="projects-state">
    <LoadingSpinner mensaje="Cargando tus proyectos..." />
  </div>
  <div v-else-if="mensajeError" class="projects-state projects-error" role="alert">
    <p>{{ mensajeError }}</p>
    <button type="button" @click="cargarProyectos">Reintentar</button>
  </div>
  <div v-else class="projects-workspace">
    <AppSidebar :es-administrador="false" />
    <main class="projects-main">
      <p v-if="mensajeErrorAccion" class="projects-action-error" role="alert">
        {{ mensajeErrorAccion }}
      </p>
      <p v-if="mensajeExitoAccion" class="projects-action-success" role="status">
        {{ mensajeExitoAccion }}
      </p>
      <TablaProyectos
        :proyectos="proyectos"
        :es-administrador="false"
        :fase-actualizando-id="faseActualizandoId"
        @avanzar-fase="avanzarFase"
      />
    </main>
  </div>
</template>

<style scoped>
.projects-state {
  display: flex;
  flex: 1;
  width: 100%;
  min-height: calc(100vh - 64px - 48px);
  background: #f8fafc;
}

.projects-state > .loading-container {
  flex: 1;
  min-height: calc(100vh - 64px - 48px);
}

.projects-error {
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 12px;
  padding: 32px;
  color: #b91c1c;
  text-align: center;
}

.projects-error p {
  margin: 0;
}

.projects-error button {
  border: 1px solid #f87171;
  border-radius: 6px;
  background: #fff;
  color: #b91c1c;
  cursor: pointer;
  padding: 8px 14px;
}

.projects-workspace {
  display: flex;
  min-height: calc(100vh - 64px - 48px);
  background: #f8fafc;
  width: 100%;
}

.projects-main {
  flex: 1;
  padding: 28px 34px;
  display: flex;
  flex-direction: column;
  gap: 24px;
  max-width: 1440px;
}

.projects-action-error,
.projects-action-success {
  margin: 0;
  padding: 12px 16px;
  border-radius: 8px;
}

.projects-action-error {
  background: #fef2f2;
  color: #b91c1c;
}

.projects-action-success {
  background: #f0fdfa;
  color: #0f766e;
}

@media (max-width: 768px) {
  .projects-main {
    padding: 20px 16px;
  }
}
</style>
