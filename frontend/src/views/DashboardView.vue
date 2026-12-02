<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue'
import PanelAlertas from '@/components/dashboard/PanelAlertas.vue'
import { useRoute } from 'vue-router'
import TablaProyectos from '@/components/dashboard/TablaProyectos.vue'
import TarjetaResumen from '@/components/dashboard/TarjetaResumen.vue'
import LoadingSpinner from '@/components/LoadingSpinner.vue'
import AppSidebar from '@/components/AppSidebar.vue'
import {
  fetchDashboard,
  registrarIntegranteApi,
  crearProyectoApi,
  eliminarProyectoApi,
  type AlarmaItem,
  type ProyectoItem
} from '@/services/dashboard'

const route = useRoute()

const cargando = ref(false)
const rolCargado = ref(false)
const esAdministrador = ref(false)
const mensajeError = ref('')
const mensajeExito = ref('')
const resumen = ref<{ totalProyectos: number | null; totalUsuarios: number | null }>({
  totalProyectos: null,
  totalUsuarios: null
})

const proyectos = ref<ProyectoItem[]>([])
const alarmas = ref<AlarmaItem[]>([])

const proyectoSeleccionadoId = ref<number | string>('')

const proyectoSeleccionado = computed(() =>
  proyectos.value.find((p) => String(p.id) === String(proyectoSeleccionadoId.value)) || null
)

const integrantesActuales = computed(() => proyectoSeleccionado.value?.integrantes || [])

const formIntegrante = reactive({
  proyectoId: '' as number | string,
  nombreCompleto: '',
  rol: 'Implementador',
  permiso: 'Solo lectura'
})

const mostrarModalProyecto = ref(false)
const formProyecto = reactive({
  nombre: '',
  faseActual: 'Análisis de Requisitos'
})

const cargarDatos = async () => {
  cargando.value = true
  rolCargado.value = false
  mensajeError.value = ''
  try {
    const data = await fetchDashboard()
    esAdministrador.value = data.usuario.esAdministrador
    alarmas.value = data.alarmas ?? []
    if (data.resumen) {
      resumen.value = {
        totalProyectos: data.resumen.totalProyectos ?? data.resumen.proyectosActivos ?? data.proyectos.length,
        totalUsuarios: data.resumen.totalUsuarios,
      }
    }
    if (Array.isArray(data.proyectos)) {
      proyectos.value = data.proyectos
      const primerId = data.proyectos[0]?.id
      if (primerId !== undefined) {
        proyectoSeleccionadoId.value = primerId
        formIntegrante.proyectoId = primerId
      }
    }
    rolCargado.value = true
  } catch (error) {
    rolCargado.value = false
    mensajeError.value =
      error instanceof Error
        ? error.message
        : 'No se pudo cargar el dashboard. Intenta nuevamente.'
  } finally {
    cargando.value = false
  }
}

onMounted(() => {
  cargarDatos()
})

const handleRegistrarIntegrante = async () => {
  mensajeError.value = ''
  mensajeExito.value = ''
  if (!formIntegrante.nombreCompleto.trim()) {
    mensajeError.value = 'Debes indicar el nombre del usuario que deseas registrar.'
    return
  }

  try {
    await registrarIntegranteApi({ ...formIntegrante })
    mensajeExito.value = 'El integrante fue registrado correctamente.'
    await cargarDatos()
    limpiarFormIntegrante()
  } catch (error) {
    mensajeError.value =
      error instanceof Error
        ? error.message
        : 'No se pudo registrar el integrante. Verifica que el usuario y el rol existan.'
  }
}

const limpiarFormIntegrante = () => {
  formIntegrante.nombreCompleto = ''
  formIntegrante.rol = 'Implementador'
  formIntegrante.permiso = 'Solo lectura'
}

const handleCrearProyecto = async () => {
  mensajeError.value = ''
  mensajeExito.value = ''
  if (!formProyecto.nombre.trim()) {
    mensajeError.value = 'Debes indicar el nombre del proyecto.'
    return
  }

  try {
    await crearProyectoApi({
      nombre: formProyecto.nombre.trim(),
      descripcion: formProyecto.faseActual.trim(),
    })
    mensajeExito.value = 'El proyecto fue creado correctamente.'
    mostrarModalProyecto.value = false
    await cargarDatos()
    formProyecto.nombre = ''
  } catch (error) {
    mensajeError.value =
      error instanceof Error
        ? error.message
        : 'No se pudo crear el proyecto. Intenta nuevamente.'
  }
}

const handleEliminarProyecto = async (id: number | string) => {
  mensajeError.value = ''
  mensajeExito.value = ''
  try {
    await eliminarProyectoApi(id)
    mensajeExito.value = 'El proyecto fue eliminado correctamente.'
    await cargarDatos()
  } catch (error) {
    mensajeError.value =
      error instanceof Error
        ? error.message
        : 'No se pudo eliminar el proyecto. Intenta nuevamente.'
  }
}

const getRolBadgeClass = (rol: string) => {
  const r = rol.toUpperCase()
  if (r.includes('ANALISTA')) return 'role-yellow'
  if (r.includes('LÍDER') || r.includes('LIDER') || r.includes('JEFE')) return 'role-blue'
  return 'role-gray'
}
</script>

<template>
  <div v-if="cargando" class="dashboard-state">
    <LoadingSpinner mensaje="Cargando información del dashboard..." />
  </div>
  <div v-else-if="mensajeError && !rolCargado" class="dashboard-state dashboard-error" role="alert">
    {{ mensajeError }}
    <button type="button" @click="cargarDatos">Reintentar</button>
  </div>

  <div v-else-if="rolCargado" class="workspace-wrapper">
    <AppSidebar :es-administrador="esAdministrador" />
    <!--
    <aside class="vibedocs-sidebar">
      <div class="sidebar-group-title">MÓDULOS</div>

      <nav class="sidebar-menu">
        <RouterLink
          to="/dashboard"
          class="menu-link"
          :class="{ active: route.path === '/dashboard' }"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
            <rect x="3" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" />
            <rect x="14" y="14" width="7" height="7" rx="1.5" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" />
          </svg>
          <span>Dashboard</span>
        </RouterLink>

        <RouterLink
          to="/proyectos"
          class="menu-link"
          :class="{ active: route.path.startsWith('/proyectos') || route.path === '/' }"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
            <path stroke-linecap="round" stroke-linejoin="round" d="M20 7h-4V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v2H4a2 2 0 00-2 2v10a2 2 0 002 2h16a2 2 0 002-2V9a2 2 0 00-2-2z" />
          </svg>
          <span>Proyectos</span>
        </RouterLink>

        <RouterLink
          v-if="esAdministrador"
          to="/usuarios"
          class="menu-link"
          :class="{ active: route.path.startsWith('/usuarios') }"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
            <path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <span>Usuarios</span>
        </RouterLink>

        <RouterLink
          to="/documentos"
          class="menu-link"
          :class="{ active: route.path.startsWith('/documentos') }"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
            <path stroke-linecap="round" stroke-linejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <span>Documentos</span>
        </RouterLink>

        <RouterLink
          to="/reportes"
          class="menu-link"
          :class="{ active: route.path.startsWith('/reportes') }"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
            <path stroke-linecap="round" stroke-linejoin="round" d="M9 19v-6m4 6V9m4 10V5" />
          </svg>
          <span>Reportes</span>
        </RouterLink>

        <RouterLink
          to="/configuracion"
          class="menu-link"
          :class="{ active: route.path.startsWith('/configuracion') }"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
            <path stroke-linecap="round" stroke-linejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
          <span>Configuración</span>
        </RouterLink>
      </nav>

    </aside>
    -->

    <main class="workspace-main">
      <div v-if="mensajeError" class="dashboard-message error-message" role="alert">
        {{ mensajeError }}
        <button type="button" aria-label="Cerrar mensaje" @click="mensajeError = ''">×</button>
      </div>
      <div v-if="mensajeExito" class="dashboard-message success-message" role="status">
        {{ mensajeExito }}
        <button type="button" aria-label="Cerrar mensaje" @click="mensajeExito = ''">×</button>
      </div>
      <div v-if="(resumen.totalUsuarios !== null) && (esAdministrador)"  class="summary-row">
        <TarjetaResumen
          titulo="Proyectos Registrados"
          :valor="proyectos.length"
          detalle="Activos"
        />
        <TarjetaResumen
          titulo="Usuarios Totales"
          :valor="resumen.totalUsuarios"
          detalle="En plataforma"
        />
        <TarjetaResumen titulo="Alertas Activas" :valor="alarmas.length" detalle="Inconsistencias" />
      </div>
      <PanelAlertas :alarmas="alarmas" />
      <TablaProyectos
        :proyectos="proyectos"
        :es-administrador="esAdministrador"
        @nuevo-proyecto="mostrarModalProyecto = true"
        @eliminar-proyecto="handleEliminarProyecto"
        @seleccionar-proyecto="(id) => { proyectoSeleccionadoId = id; formIntegrante.proyectoId = id }"
      />

      <div v-if="esAdministrador" class="bottom-admin-grid">
        <section class="members-card">
          <div class="members-header">
            <div class="selector-group">
              <span class="members-title">Integrantes de:</span>
              <select
                v-model="proyectoSeleccionadoId"
                class="project-dropdown"
                :disabled="proyectos.length === 0"
              >
                <option v-if="proyectos.length === 0" value="">Sin proyectos</option>
                <option v-for="prj in proyectos" :key="prj.id" :value="prj.id">
                  {{ prj.nombre }}
                </option>
              </select>
            </div>

            <span class="active-count-badge">
              {{ integrantesActuales.length }} INTEGRANTES ACTIVOS
            </span>
          </div>

          <p class="members-subtitle">
            Gestione los permisos y roles de los miembros asignados
          </p>

          <div v-if="integrantesActuales.length === 0" class="empty-members">
            No hay integrantes asignados a este proyecto todavía.
          </div>

          <div v-else class="members-table-wrap">
            <table class="members-table">
              <thead>
                <tr>
                  <th>Miembro</th>
                  <th>Rol Asignado</th>
                  <th>Permiso</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in integrantesActuales" :key="item.id">
                  <td class="member-name">{{ item.nombre }}</td>
                  <td>
                    <span :class="['role-pill', getRolBadgeClass(item.rolAsignado)]">
                      {{ item.rolAsignado }}
                    </span>
                  </td>
                  <td class="member-perm">{{ item.permiso }}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section class="add-member-card">
          <div class="form-card-header">
            <svg class="user-plus-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M16 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
              <circle cx="8.5" cy="7" r="4" />
              <line x1="20" y1="8" x2="20" y2="14" />
              <line x1="23" y1="11" x2="17" y2="11" />
            </svg>
            <h3 class="form-card-title">Añadir Integrante</h3>
          </div>

          <p class="form-card-desc">
            Involucre a un nuevo miembro del equipo definiendo su rol principal de manera inmediata.
          </p>

          <form class="member-form" @submit.prevent="handleRegistrarIntegrante">
            <div class="field-group">
              <label>Seleccionar Proyecto</label>
              <select v-model="formIntegrante.proyectoId" :disabled="proyectos.length === 0" required>
                <option v-for="prj in proyectos" :key="prj.id" :value="prj.id">
                  {{ prj.nombre }}
                </option>
              </select>
            </div>

            <div class="field-group">
              <label>Nombre Completo</label>
              <input
                v-model="formIntegrante.nombreCompleto"
                type="text"
                placeholder="Ej. Juan Pérez"
                required
              />
            </div>

            <div class="field-group">
              <label>Rol Predeterminado</label>
              <select v-model="formIntegrante.rol">
                <option value="Implementador">Implementador</option>
                <option value="Analista">Analista</option>
                <option value="Tester">Tester</option>
                <option value="Jefe de proyecto">Jefe de proyecto</option>
                <option value="Diseñador">Diseñador</option>
              </select>
            </div>

            <div class="field-group">
              <label>Permiso</label>
              <select v-model="formIntegrante.permiso">
                <option value="Solo lectura">Solo lectura</option>
                <option value="Editor">Editor</option>
                <option value="Comentador">Comentador</option>
              </select>
            </div>

            <div class="form-buttons">
              <button type="button" class="btn-discard" @click="limpiarFormIntegrante">
                Descartar
              </button>
              <button type="submit" class="btn-submit" :disabled="proyectos.length === 0">
                Registrar
              </button>
            </div>
          </form>
        </section>
      </div>
    </main>

    <div v-if="mostrarModalProyecto" class="modal-backdrop" @click.self="mostrarModalProyecto = false">
      <div class="modal-card">
        <h3 class="modal-title">Crear Nuevo Proyecto</h3>
        <form class="member-form" @submit.prevent="handleCrearProyecto">
          <div class="field-group">
            <label>Nombre del Proyecto</label>
            <input v-model="formProyecto.nombre" type="text" placeholder="Nombre del proyecto" required />
          </div>
          <div class="field-group">
            <label>Fase Inicial</label>
            <input v-model="formProyecto.faseActual" type="text" required />
          </div>
          <div class="form-buttons">
            <button type="button" class="btn-discard" @click="mostrarModalProyecto = false">Cancelar</button>
            <button type="submit" class="btn-submit">Guardar Proyecto</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dashboard-message {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  border-radius: 8px;
  font-size: 0.85rem;
  font-weight: 600;
}

.dashboard-message button {
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
  font-size: 1.15rem;
  line-height: 1;
}

.error-message {
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #b91c1c;
}

.success-message {
  background: #ecfdf5;
  border: 1px solid #a7f3d0;
  color: #047857;
}

.dashboard-state {
  display: flex;
  flex: 1;
  width: 100%;
  min-height: 0;
  background: #f8fafc;
}

.dashboard-state > .loading-container {
  flex: 1;
  min-height: calc(100vh - 64px - 48px);
}

.dashboard-error {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 12px;
  padding: 32px;
  color: #b91c1c;
  font-size: 0.9rem;
  text-align: center;
  background: #f8fafc;
}

.dashboard-error button {
  border: 1px solid #f87171;
  border-radius: 6px;
  background: #fff;
  color: #b91c1c;
  cursor: pointer;
  padding: 8px 14px;
  font-weight: 600;
}

.workspace-wrapper {
  display: flex;
  min-height: calc(100vh - 64px - 48px);
  background-color: #f8fafc;
  width: 100%;
}

.vibedocs-sidebar {
  width: 230px;
  background-color: #ffffff;
  border-right: 1px solid #e5e7eb;
  padding: 22px 14px;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
}

.sidebar-group-title {
  font-size: 0.68rem;
  font-weight: 700;
  color: #94a3b8;
  letter-spacing: 0.06em;
  padding: 0 12px;
  margin-bottom: 10px;
}

.sidebar-menu {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.menu-link {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 8px;
  text-decoration: none;
  font-size: 0.86rem;
  font-weight: 500;
  color: #475569;
  transition: all 0.15s ease;
}

.menu-link svg {
  width: 18px;
  height: 18px;
  color: #475569;
}

.menu-link:hover {
  background-color: #f1f5f9;
  color: #0f172a;
}

.menu-link.active {
  background-color: #ccf6ec;
  color: #0f766e;
  font-weight: 600;
}

.menu-link.active svg {
  color: #0f766e;
}

.workspace-main {
  flex: 1;
  padding: 28px 34px;
  display: flex;
  flex-direction: column;
  gap: 24px;
  max-width: 1440px;
}

.summary-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 16px;
}

.bottom-admin-grid {
  display: grid;
  grid-template-columns: 1.85fr 1fr;
  gap: 24px;
  align-items: start;
}

.members-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 24px 28px;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
}

.members-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.selector-group {
  display: flex;
  align-items: center;
  gap: 12px;
}

.members-title {
  font-size: 1rem;
  font-weight: 700;
  color: #0f172a;
}

.project-dropdown {
  padding: 7px 14px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  font-size: 0.82rem;
  color: #1e293b;
  background-color: #ffffff;
  min-width: 220px;
  outline: none;
}

.active-count-badge {
  background-color: #f1f5f9;
  color: #475569;
  font-size: 0.68rem;
  font-weight: 700;
  padding: 5px 10px;
  border-radius: 6px;
  letter-spacing: 0.04em;
}

.members-subtitle {
  font-size: 0.8rem;
  color: #64748b;
  margin: 12px 0 18px 0;
}

.members-table-wrap {
  border: 1px solid #f1f5f9;
  border-radius: 8px;
  overflow: hidden;
}

.members-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.84rem;
}

.members-table thead tr {
  background-color: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
}

.members-table th {
  text-align: left;
  padding: 10px 16px;
  font-size: 0.74rem;
  font-weight: 700;
  color: #475569;
}

.members-table td {
  padding: 13px 16px;
  border-bottom: 1px solid #f1f5f9;
}

.member-name {
  font-weight: 700;
  color: #1e293b;
}

.member-perm {
  color: #64748b;
}

.role-pill {
  display: inline-block;
  padding: 3px 9px;
  border-radius: 6px;
  font-size: 0.68rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.role-yellow {
  background-color: #fef3c7;
  color: #b45309;
}

.role-gray {
  background-color: #f1f5f9;
  color: #475569;
}

.role-blue {
  background-color: #dbeafe;
  color: #1d4ed8;
}

.empty-members {
  padding: 28px;
  text-align: center;
  font-size: 0.84rem;
  color: #94a3b8;
  background: #f8fafc;
  border-radius: 8px;
}

.add-member-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
}

.form-card-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.user-plus-icon {
  width: 19px;
  height: 19px;
  color: #0d9488;
}

.form-card-title {
  font-size: 0.98rem;
  font-weight: 700;
  color: #0f172a;
  margin: 0;
}

.form-card-desc {
  font-size: 0.78rem;
  color: #64748b;
  line-height: 1.45;
  margin: 0 0 18px 0;
}

.member-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.field-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field-group label {
  font-size: 0.74rem;
  font-weight: 700;
  color: #334155;
}

.field-group input,
.field-group select {
  padding: 9px 12px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  font-size: 0.82rem;
  color: #1e293b;
  background-color: #ffffff;
  outline: none;
  transition: border-color 0.15s;
}

.field-group input:focus,
.field-group select:focus {
  border-color: #0d9488;
}

.form-buttons {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-top: 8px;
}

.btn-discard {
  background-color: #f8fafc;
  color: #475569;
  border: 1px solid #e2e8f0;
  padding: 10px;
  border-radius: 8px;
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
}

.btn-discard:hover {
  background-color: #f1f5f9;
}

.btn-submit {
  background-color: #008779;
  color: #ffffff;
  border: none;
  padding: 10px;
  border-radius: 8px;
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
}

.btn-submit:hover {
  background-color: #006f63;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 60;
}

.modal-card {
  background: #ffffff;
  border-radius: 12px;
  padding: 24px;
  width: 100%;
  max-width: 400px;
  border: 1px solid #e2e8f0;
}

.modal-title {
  margin: 0 0 16px 0;
  font-size: 1.05rem;
  font-weight: 700;
  color: #0f172a;
}

@media (max-width: 1080px) {
  .bottom-admin-grid {
    grid-template-columns: 1fr;
  }
}
</style>