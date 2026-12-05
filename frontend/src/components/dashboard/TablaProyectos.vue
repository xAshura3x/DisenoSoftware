<script setup lang="ts">
import { ref, computed } from 'vue'
import { FASES_PROYECTO, type ProyectoItem } from '@/services/dashboard'

const props = defineProps<{
  proyectos: ProyectoItem[]
  esAdministrador: boolean
  faseActualizandoId?: string | number | null
}>()

const emit = defineEmits<{
  (e: 'nuevo-proyecto'): void
  (e: 'editar-proyecto', proyecto: ProyectoItem): void
  (e: 'eliminar-proyecto', id: number | string): void
  (e: 'seleccionar-proyecto', id: number | string): void
  (e: 'avanzar-fase', id: number | string): void
}>()

const busqueda = ref('')
const filtroEstado = ref('TODOS')

const proyectosFiltrados = computed(() => {
  return props.proyectos.filter((p) => {
    const coincideTexto =
      p.nombre.toLowerCase().includes(busqueda.value.toLowerCase()) ||
      (p.lider ?? '').toLowerCase().includes(busqueda.value.toLowerCase()) ||
      (p.faseActual ?? '').toLowerCase().includes(busqueda.value.toLowerCase())

    const coincideEstado =
      filtroEstado.value === 'TODOS' || (p.estado ?? '').toUpperCase() === filtroEstado.value

    return coincideTexto && coincideEstado
  })
})

const getEstadoClass = (estado?: string) => {
  switch ((estado ?? '').toUpperCase()) {
    case 'EN PROGRESO': return 'pill-blue'
    case 'PRUEBAS': return 'pill-yellow'
    case 'COMPLETADO': return 'pill-green'
    case 'SUSPENDIDO': return 'pill-red'
    default: return 'pill-gray'
  }
}

const puedeAvanzarFase = (proyecto: ProyectoItem) =>
  proyecto.miPermiso === 'EDITOR' &&
  (proyecto.miRol ?? '').split(',').some((rol) => rol.trim() === 'Jefe de proyecto') &&
  FASES_PROYECTO.indexOf(proyecto.faseActual) < FASES_PROYECTO.length - 1
</script>

<template>
  <section class="projects-card">
    <!-- Cabecera con título, buscador, filtro y botón -->
    <div class="card-top-bar">
      <div class="title-block">
        <h2 class="section-title">
          {{ esAdministrador ? 'Gestión de Proyectos' : 'Mis Proyectos' }}
        </h2>
        <p class="section-subtitle">
          {{
            esAdministrador
              ? 'Supervise, planifique y administre el flujo de documentos por proyecto'
              : 'Información general y estado actual de los proyectos en los que participa'
          }}
        </p>
      </div>

      <div class="controls-row">
        <!-- Buscador -->
        <div class="search-input-wrapper">
          <svg class="search-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8">
            <path stroke-linecap="round" stroke-linejoin="round" d="M19 19l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            v-model="busqueda"
            type="text"
            placeholder="Buscar proyecto..."
            class="search-input"
          />
        </div>

        <!-- Filtro de Estados -->
        <div class="filter-select-wrapper">
          <svg class="filter-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8">
            <path stroke-linecap="round" stroke-linejoin="round" d="M3 5h14M6 10h8M9 15h2" />
          </svg>
          <select v-model="filtroEstado" class="filter-select">
            <option value="TODOS">Todos los Estados</option>
            <option value="EN PROGRESO">En Progreso</option>
            <option value="PRUEBAS">Pruebas</option>
            <option value="COMPLETADO">Completado</option>
            <option value="SUSPENDIDO">Suspendido</option>
          </select>
        </div>

        <!-- Botón Nuevo Proyecto (Solo Admin) -->
        <button
          v-if="esAdministrador"
          type="button"
          class="btn-new-project"
          @click="emit('nuevo-proyecto')"
        >
          <svg viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clip-rule="evenodd" />
          </svg>
          <span>Nuevo Proyecto</span>
        </button>
      </div>
    </div>

    <!-- Estado Vacío -->
    <div v-if="proyectosFiltrados.length === 0" class="empty-box">
      <p class="empty-main">
        {{
          proyectos.length === 0
            ? esAdministrador
              ? 'Aún no hay proyectos creados en el sistema.'
              : 'Aún no estás inscrito en ningún proyecto.'
            : 'No se encontraron proyectos con esos criterios de búsqueda.'
        }}
      </p>
    </div>

    <!-- Tabla de Proyectos -->
    <div v-else class="table-wrapper">
      <table class="vibedocs-table">
        <thead>
          <tr>
            <th>Nombre del Proyecto</th>
            <th>Fase Actual</th>
            <th>Curso</th>
            <th v-if="!esAdministrador">Mis roles</th>
            <th>Líder de Proyecto</th>
            <th>Estado</th>
            <th v-if="esAdministrador" class="text-right">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="prj in proyectosFiltrados"
            :key="prj.id"
            class="table-row"
            @click="emit('seleccionar-proyecto', prj.id)"
          >
            <td class="col-name">
              <div class="folder-icon-box">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                  <path stroke-linecap="round" stroke-linejoin="round" d="M10 13h4m0 0l-1.5-1.5M14 13l-1.5 1.5" />
                </svg>
              </div>
              <RouterLink
                :to="`/proyectos/${prj.id}/elementos`"
                class="project-title project-link"
                title="Ver elementos del proyecto"
                @click.stop
              >
                {{ prj.nombre }}
              </RouterLink>
            </td>

            <td class="col-muted" @click.stop>
              <div class="phase-cell">
                <span>{{ prj.faseActual }}</span>
                <button
                  v-if="!esAdministrador && puedeAvanzarFase(prj)"
                  type="button"
                  class="phase-advance-btn"
                  :disabled="String(faseActualizandoId) === String(prj.id)"
                  @click="emit('avanzar-fase', prj.id)"
                >
                  {{
                    String(faseActualizandoId) === String(prj.id)
                      ? 'Actualizando...'
                      : 'Avanzar fase'
                  }}
                </button>
              </div>
            </td>
            <td class="col-muted">{{ prj.curso?.nombre || 'Sin curso asignado' }}</td>
            <td v-if="!esAdministrador" class="col-muted">{{ prj.miRol || 'Sin roles asignados' }}</td>
            <td class="col-muted">{{ prj.lider || 'Sin líder asignado' }}</td>

            <td>
              <span :class="['status-pill', getEstadoClass(prj.estado)]">
                {{ prj.estado || 'Activo' }}
              </span>
            </td>

            <td v-if="esAdministrador" class="col-actions" @click.stop>
              <button
                type="button"
                class="action-icon-btn"
                title="Editar proyecto"
                @click="emit('editar-proyecto', prj)"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L6.832 19.82a4.5 4.5 0 01-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 011.13-1.897L16.863 4.487zm0 0L19.5 7.125" />
                </svg>
              </button>
              <button
                type="button"
                class="action-icon-btn delete"
                title="Eliminar proyecto"
                @click="emit('eliminar-proyecto', prj.id)"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
                </svg>
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<style scoped>
.projects-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 24px 28px;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
}

.card-top-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.section-title {
  font-size: 1.15rem;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 4px 0;
}

.section-subtitle {
  font-size: 0.82rem;
  color: #64748b;
  margin: 0;
}

.controls-row {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

/* Buscador */
.search-input-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.search-icon {
  position: absolute;
  left: 12px;
  width: 15px;
  height: 15px;
  color: #94a3b8;
}

.search-input {
  padding: 8px 12px 8px 34px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  font-size: 0.82rem;
  color: #1e293b;
  width: 210px;
  background-color: #ffffff;
  outline: none;
  transition: border-color 0.15s;
}

.search-input:focus {
  border-color: #0d9488;
}

/* Selector Filtro */
.filter-select-wrapper {
  position: relative;
  display: flex;
  align-items: center;
}

.filter-icon {
  position: absolute;
  left: 11px;
  width: 15px;
  height: 15px;
  color: #475569;
  pointer-events: none;
}

.filter-select {
  padding: 8px 14px 8px 32px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  font-size: 0.82rem;
  font-weight: 500;
  color: #334155;
  background-color: #ffffff;
  cursor: pointer;
  outline: none;
}

/* Botón + Nuevo Proyecto */
.btn-new-project {
  background-color: #008779;
  color: #ffffff;
  border: none;
  border-radius: 8px;
  padding: 8px 16px;
  font-size: 0.82rem;
  font-weight: 600;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  transition: background-color 0.15s;
}

.btn-new-project svg {
  width: 15px;
  height: 15px;
}

.btn-new-project:hover {
  background-color: #006f63;
}

/* Tabla */
.table-wrapper {
  border: 1px solid #f1f5f9;
  border-radius: 8px;
  overflow: hidden;
}

.vibedocs-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.84rem;
}

.vibedocs-table thead tr {
  background-color: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
}

.vibedocs-table th {
  text-align: left;
  padding: 11px 16px;
  font-size: 0.76rem;
  font-weight: 700;
  color: #475569;
}

.vibedocs-table td {
  padding: 14px 16px;
  border-bottom: 1px solid #f1f5f9;
  vertical-align: middle;
}

.table-row {
  cursor: pointer;
  transition: background-color 0.12s;
}

.table-row:hover {
  background-color: #f8fafc;
}

.col-name {
  display: flex;
  align-items: center;
  gap: 12px;
}

.folder-icon-box {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background-color: #ccfbf1;
  color: #0d9488;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.folder-icon-box svg {
  width: 17px;
  height: 17px;
}

.project-title {
  font-weight: 700;
  color: #1e293b;
}

.project-link {
  text-decoration: none;
}

.project-link:hover {
  color: #0d9488;
  text-decoration: underline;
}

.col-muted {
  color: #64748b;
}

.phase-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.phase-advance-btn {
  border: 1px solid #99f6e4;
  border-radius: 6px;
  padding: 5px 8px;
  background: #f0fdfa;
  color: #0f766e;
  cursor: pointer;
  font-size: 0.72rem;
  font-weight: 600;
  white-space: nowrap;
}

.phase-advance-btn:hover {
  background: #ccfbf1;
}

.phase-advance-btn:disabled {
  cursor: wait;
  opacity: 0.65;
}

.role-tag {
  font-weight: 600;
  color: #334155;
  margin-right: 4px;
}

.perm-sub {
  font-size: 0.76rem;
  color: #94a3b8;
}

/* Píldoras de Estado */
.status-pill {
  display: inline-block;
  padding: 4px 10px;
  border-radius: 9999px;
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.03em;
  text-transform: uppercase;
}

.pill-blue {
  background-color: #dbeafe;
  color: #1d4ed8;
}

.pill-yellow {
  background-color: #fef3c7;
  color: #b45309;
}

.pill-green {
  background-color: #d1fae5;
  color: #047857;
}

.pill-red {
  background-color: #fee2e2;
  color: #b91c1c;
}

.pill-gray {
  background-color: #f1f5f9;
  color: #475569;
}

.text-right {
  text-align: right;
}

.col-actions {
  text-align: left;
  white-space: nowrap;
}

.action-icon-btn {
  background: transparent;
  border: none;
  color: #475569;
  padding: 4px 6px;
  cursor: pointer;
  border-radius: 4px;
  transition: color 0.15s, background-color 0.15s;
}

.action-icon-btn svg {
  width: 17px;
  height: 17px;
}

.action-icon-btn:hover {
  color: #0f172a;
  background-color: #f1f5f9;
}

.action-icon-btn.delete:hover {
  color: #dc2626;
  background-color: #fef2f2;
}

.empty-box {
  padding: 40px 16px;
  text-align: center;
  color: #64748b;
  background-color: #f8fafc;
  border-radius: 8px;
  border: 1px dashed #cbd5e1;
}

.empty-main {
  margin: 0;
  font-size: 0.88rem;
}
</style>
