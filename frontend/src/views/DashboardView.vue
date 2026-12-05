<script setup lang="ts">
import { ref, reactive, computed, onMounted, watch } from 'vue'
import TablaProyectos from '@/components/dashboard/TablaProyectos.vue'
import TarjetaResumen from '@/components/dashboard/TarjetaResumen.vue'
import LoadingSpinner from '@/components/LoadingSpinner.vue'
import AppSidebar from '@/components/AppSidebar.vue'
import {
  fetchDashboard,
  FASES_PROYECTO,
  registrarIntegranteApi,
  actualizarIntegranteApi,
  crearProyectoApi,
  actualizarProyectoApi,
  eliminarProyectoApi,
  listarCursosProyectoApi,
  listarRolesProyectoApi,
  listarUsuariosProyectoApi,
  type CursoProyectoItem,
  type FaseProyecto,
  type IntegranteItem,
  type ProyectoCreado,
  type ProyectoItem,
  type RolProyectoItem,
  type UsuarioAsignable
} from '@/services/dashboard'

const cargando = ref(false)
const rolCargado = ref(false)
const mensajeError = ref('')
const mensajeExito = ref('')
const resumen = ref<{ totalProyectos: number | null; totalUsuarios: number | null }>({
  totalProyectos: null,
  totalUsuarios: null
})

const proyectos = ref<ProyectoItem[]>([])
const usuariosProyecto = ref<UsuarioAsignable[]>([])
const rolesProyecto = ref<RolProyectoItem[]>([])
const cursosProyecto = ref<CursoProyectoItem[]>([])
const cargandoOpcionesProyecto = ref(false)
const guardandoProyecto = ref(false)
const proyectoPendiente = ref<ProyectoCreado | null>(null)

const proyectoSeleccionadoId = ref<number | string>('')
const editandoIntegranteId = ref<string | number | null>(null)
const mensajeErrorIntegrante = ref('')
const mensajeExitoIntegrante = ref('')

const proyectoSeleccionado = computed(() =>
  proyectos.value.find((p) => String(p.id) === String(proyectoSeleccionadoId.value)) || null
)

const integrantesActuales = computed(() => proyectoSeleccionado.value?.integrantes || [])
const usuariosDisponiblesIntegrante = computed(() => {
  const usuariosAsignados = new Set(
    integrantesActuales.value
      .filter((integrante) => String(integrante.id) !== String(editandoIntegranteId.value))
      .map((integrante) => integrante.usuarioId),
  )
  return usuariosProyecto.value.filter(
    (usuario) => !usuario.esAdministrador && !usuariosAsignados.has(usuario.id),
  )
})
const valorSugerenciaUsuario = (idUsuario: string) => {
  const usuario = usuariosProyecto.value.find((item) => item.id === idUsuario)
  if (!usuario) return ''
  const nombreNormalizado = usuario.nombre.trim().toLocaleLowerCase()
  const nombreDuplicado = usuariosProyecto.value.filter(
    (item) => item.nombre.trim().toLocaleLowerCase() === nombreNormalizado,
  ).length > 1
  return nombreDuplicado ? `${usuario.nombre} (${usuario.correo})` : usuario.nombre
}
const idUsuarioIntegrante = computed(
  () =>
    usuariosDisponiblesIntegrante.value.find(
      (usuario) => valorSugerenciaUsuario(usuario.id) === formIntegrante.nombreUsuario,
    )?.id ?? '',
)
const idUsuarioProyecto = computed(
  () =>
    usuariosProyecto.value.find(
      (usuario) => valorSugerenciaUsuario(usuario.id) === formProyecto.nombreUsuario,
    )?.id ?? '',
)
const sugerenciasIntegrante = computed(() =>
  usuariosDisponiblesIntegrante.value.map((usuario) => ({
    id: usuario.id,
    valor: valorSugerenciaUsuario(usuario.id),
  })),
)
const sugerenciasProyecto = computed(() =>
  usuariosProyecto.value.map((usuario) => ({
    id: usuario.id,
    valor: valorSugerenciaUsuario(usuario.id),
  })),
)

const formIntegrante = reactive({
  proyectoId: '' as number | string,
  nombreUsuario: '',
  idsRoles: [] as string[],
  permiso: 'LECTURA' as 'LECTURA' | 'EDITOR' | 'COMENTARIO'
})

const mostrarModalProyecto = ref(false)
const proyectoEnEdicion = ref<ProyectoItem | null>(null)
const guardandoEdicionProyecto = ref(false)
const formEdicionProyecto = reactive({
  nombre: '',
  descripcion: '',
  idCurso: '',
  faseActual: FASES_PROYECTO[0] as FaseProyecto,
})
const proyectoAEliminar = ref<ProyectoItem | null>(null)
const confirmandoEliminacion = ref(false)

const rolImplementadorId = computed(
  () => rolesProyecto.value.find((rol) => rol.nombre === 'Implementador')?.id ?? '',
)

const cargarCatalogosAdministracion = async () => {
  cargandoOpcionesProyecto.value = true
  try {
    const [usuarios, roles, cursos] = await Promise.all([
      listarUsuariosProyectoApi(),
      listarRolesProyectoApi(),
      listarCursosProyectoApi(),
    ])
    usuariosProyecto.value = usuarios.filter((usuario) => !usuario.esAdministrador)
    rolesProyecto.value = roles
    cursosProyecto.value = cursos
    if (formIntegrante.idsRoles.length === 0 && rolImplementadorId.value) {
      formIntegrante.idsRoles = [rolImplementadorId.value]
    }
    if (formProyecto.idsRoles.length === 0) {
      const liderId = roles.find((rol) => rol.nombre === 'Jefe de proyecto')?.id
      formProyecto.idsRoles = [liderId ?? roles[0]?.id ?? ''].filter(Boolean)
    }
    if (!formProyecto.idCurso) formProyecto.idCurso = cursos[0]?.id ?? ''
  } finally {
    cargandoOpcionesProyecto.value = false
  }
}
const formProyecto = reactive({
  nombre: '',
  descripcion: '',
  idCurso: '',
  faseActual: FASES_PROYECTO[0] as FaseProyecto,
  nombreUsuario: '',
  idsRoles: [] as string[],
  permiso: 'LECTURA' as 'LECTURA' | 'COMENTARIO' | 'EDITOR'
})

const cargarDatos = async () => {
  cargando.value = true
  rolCargado.value = false
  mensajeError.value = ''
  try {
    const data = await fetchDashboard()
    if (data.resumen) {
      resumen.value = {
        totalProyectos: data.resumen.totalProyectos ?? data.resumen.proyectosActivos ?? data.proyectos.length,
        totalUsuarios: data.resumen.totalUsuarios,
      }
    }
    if (Array.isArray(data.proyectos)) {
      proyectos.value = data.proyectos
      if (!data.proyectos.some((proyecto) => String(proyecto.id) === String(proyectoSeleccionadoId.value))) {
        const primerId = data.proyectos[0]?.id
        if (primerId !== undefined) proyectoSeleccionadoId.value = primerId
      }
    }
    formIntegrante.proyectoId = proyectoSeleccionadoId.value
    rolCargado.value = true
    try {
      await cargarCatalogosAdministracion()
    } catch (error) {
      mensajeError.value =
        error instanceof Error ? error.message : 'No se pudieron cargar cursos, usuarios y roles.'
    }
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
  mensajeErrorIntegrante.value = ''
  mensajeExitoIntegrante.value = ''
  if (!idUsuarioIntegrante.value || formIntegrante.idsRoles.length === 0) {
    mensajeErrorIntegrante.value = 'Selecciona un usuario y al menos un rol para el proyecto.'
    return
  }

  try {
    if (editandoIntegranteId.value !== null) {
      await actualizarIntegranteApi(formIntegrante.proyectoId, editandoIntegranteId.value, {
        idsRoles: formIntegrante.idsRoles,
        permiso: formIntegrante.permiso,
      })
      mensajeExitoIntegrante.value = 'Los roles y permisos fueron actualizados correctamente.'
    } else {
      await registrarIntegranteApi({
        proyectoId: formIntegrante.proyectoId,
        idUsuario: idUsuarioIntegrante.value,
        idsRoles: formIntegrante.idsRoles,
        permiso: formIntegrante.permiso,
      })
      mensajeExitoIntegrante.value = 'El integrante fue registrado correctamente.'
    }
    await cargarDatos()
    limpiarFormIntegrante()
  } catch (error) {
    mensajeErrorIntegrante.value =
      error instanceof Error
        ? error.message
        : 'No se pudo registrar el integrante. Verifica que el usuario y el rol existan.'
  }
}

const limpiarFormIntegrante = () => {
  editandoIntegranteId.value = null
  formIntegrante.nombreUsuario = ''
  formIntegrante.idsRoles = rolImplementadorId.value ? [rolImplementadorId.value] : []
  formIntegrante.permiso = 'LECTURA'
}

const editarIntegrante = (integrante: IntegranteItem) => {
  editandoIntegranteId.value = integrante.id
  formIntegrante.nombreUsuario = valorSugerenciaUsuario(integrante.usuarioId)
  formIntegrante.idsRoles = integrante.roles.map((rol) => rol.id)
  formIntegrante.permiso = integrante.permiso as 'LECTURA' | 'EDITOR' | 'COMENTARIO'
}

watch(proyectoSeleccionadoId, (id) => {
  formIntegrante.proyectoId = id
  limpiarFormIntegrante()
})

const abrirModalProyecto = async () => {
  mostrarModalProyecto.value = true
  mensajeError.value = ''
  try {
    if (!usuariosProyecto.value.length || !rolesProyecto.value.length || !cursosProyecto.value.length) {
      await cargarCatalogosAdministracion()
    }
  } catch (error) {
    mensajeError.value =
      error instanceof Error
        ? error.message
        : 'No se pudieron cargar los integrantes y roles disponibles.'
  }
}

const limpiarFormProyecto = () => {
  formProyecto.nombre = ''
  formProyecto.descripcion = ''
  formProyecto.idCurso = cursosProyecto.value[0]?.id ?? ''
  formProyecto.faseActual = FASES_PROYECTO[0]
  formProyecto.nombreUsuario = ''
  formProyecto.idsRoles = rolesProyecto.value
    .filter((rol) => rol.nombre === 'Jefe de proyecto')
    .slice(0, 1)
    .map((rol) => rol.id)
  formProyecto.permiso = 'LECTURA'
}

const cerrarModalProyecto = () => {
  if (guardandoProyecto.value) return
  mostrarModalProyecto.value = false
  if (!proyectoPendiente.value) limpiarFormProyecto()
}

const handleCrearProyecto = async () => {
  mensajeError.value = ''
  mensajeExito.value = ''
  if (!proyectoPendiente.value && !formProyecto.nombre.trim()) {
    mensajeError.value = 'Debes indicar el nombre del proyecto.'
    return
  }
  if (!formProyecto.idCurso || !idUsuarioProyecto.value || formProyecto.idsRoles.length === 0) {
    mensajeError.value = 'Selecciona un curso, un integrante y al menos un rol para el proyecto.'
    return
  }

  guardandoProyecto.value = true
  try {
    if (!proyectoPendiente.value) {
      proyectoPendiente.value = await crearProyectoApi({
        nombre: formProyecto.nombre.trim(),
        ...(formProyecto.descripcion.trim()
          ? { descripcion: formProyecto.descripcion.trim() }
          : {}),
        idCurso: formProyecto.idCurso,
        faseActual: formProyecto.faseActual,
      })
    }
    await registrarIntegranteApi({
      proyectoId: proyectoPendiente.value.id,
      idUsuario: idUsuarioProyecto.value,
      idsRoles: formProyecto.idsRoles,
      permiso: formProyecto.permiso
    })
    proyectoPendiente.value = null
    mensajeExito.value = 'El proyecto fue creado y el integrante fue asignado correctamente.'
    guardandoProyecto.value = false
    mostrarModalProyecto.value = false
    limpiarFormProyecto()
    await cargarDatos()
  } catch (error) {
    const detalle =
      error instanceof Error
        ? error.message
        : 'Intenta nuevamente.'
    mensajeError.value = proyectoPendiente.value
      ? `El proyecto ya fue creado, pero no se pudo asignar al integrante: ${detalle} Puedes cambiar el integrante o el rol y reintentar sin crear otro proyecto.`
      : `No se pudo crear el proyecto: ${detalle}`
  } finally {
    guardandoProyecto.value = false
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

const abrirEditarProyecto = async (proyecto: ProyectoItem) => {
  mensajeError.value = ''
  try {
    if (cursosProyecto.value.length === 0) await cargarCatalogosAdministracion()
    formEdicionProyecto.nombre = proyecto.nombre
    formEdicionProyecto.descripcion = proyecto.descripcion ?? ''
    formEdicionProyecto.idCurso = proyecto.curso?.id ?? ''
    formEdicionProyecto.faseActual = proyecto.faseActual
    proyectoEnEdicion.value = proyecto
  } catch (error) {
    mensajeError.value =
      error instanceof Error ? error.message : 'No se pudieron cargar los datos del proyecto.'
  }
}

const cerrarEdicionProyecto = () => {
  if (guardandoEdicionProyecto.value) return
  proyectoEnEdicion.value = null
}

const guardarEdicionProyecto = async () => {
  if (!proyectoEnEdicion.value || guardandoEdicionProyecto.value) return
  mensajeError.value = ''
  mensajeExito.value = ''
  if (!formEdicionProyecto.nombre.trim()) {
    mensajeError.value = 'El nombre del proyecto es obligatorio.'
    return
  }
  if (!formEdicionProyecto.idCurso) {
    mensajeError.value = 'Selecciona un curso para el proyecto.'
    return
  }

  guardandoEdicionProyecto.value = true
  try {
    await actualizarProyectoApi(proyectoEnEdicion.value.id, {
      nombre: formEdicionProyecto.nombre.trim(),
      descripcion: formEdicionProyecto.descripcion.trim() || null,
      idCurso: formEdicionProyecto.idCurso,
      faseActual: formEdicionProyecto.faseActual,
    })
    proyectoEnEdicion.value = null
    mensajeExito.value = 'El proyecto fue actualizado correctamente.'
    await cargarDatos()
  } catch (error) {
    mensajeError.value =
      error instanceof Error ? error.message : 'No se pudo actualizar el proyecto.'
  } finally {
    guardandoEdicionProyecto.value = false
  }
}

const abrirConfirmacionEliminar = (id: number | string) => {
  proyectoAEliminar.value = proyectos.value.find((proyecto) => String(proyecto.id) === String(id)) ?? null
}

const cerrarConfirmacionEliminar = () => {
  if (confirmandoEliminacion.value) return
  proyectoAEliminar.value = null
}

const confirmarEliminarProyecto = async () => {
  if (!proyectoAEliminar.value || confirmandoEliminacion.value) return

  confirmandoEliminacion.value = true
  try {
    await handleEliminarProyecto(proyectoAEliminar.value.id)
    proyectoAEliminar.value = null
  } finally {
    confirmandoEliminacion.value = false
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
    <AppSidebar :es-administrador="true" />
    <main class="workspace-main">
      <div v-if="mensajeError" class="dashboard-message error-message" role="alert">
        {{ mensajeError }}
        <button type="button" aria-label="Cerrar mensaje" @click="mensajeError = ''">×</button>
      </div>
      <div v-if="mensajeExito" class="dashboard-message success-message" role="status">
        {{ mensajeExito }}
        <button type="button" aria-label="Cerrar mensaje" @click="mensajeExito = ''">×</button>
      </div>
      <div v-if="resumen.totalUsuarios !== null" class="summary-row">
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
      </div>
      <TablaProyectos
        :proyectos="proyectos"
        :es-administrador="true"
        @nuevo-proyecto="abrirModalProyecto"
        @editar-proyecto="abrirEditarProyecto"
        @eliminar-proyecto="abrirConfirmacionEliminar"
        @seleccionar-proyecto="(id) => { proyectoSeleccionadoId = id; formIntegrante.proyectoId = id }"
      />

      <div class="bottom-admin-grid">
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
          </p>

          <div v-if="integrantesActuales.length === 0" class="empty-members">
            No hay integrantes asignados a este proyecto todavía.
          </div>

          <div v-else class="members-table-wrap">
            <table class="members-table">
              <thead>
                <tr>
                  <th>Miembro</th>
                  <th>Roles Asignados</th>
                  <th>Permiso</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in integrantesActuales" :key="item.id">
                  <td class="member-name">
                    <button
                      type="button"
                      class="link-button"
                      :aria-label="`Editar roles y permisos de ${item.nombre}`"
                      @click="editarIntegrante(item)"
                    >
                      {{ item.nombre }}
                    </button>
                  </td>
                  <td>
                    <span
                      v-for="rol in item.roles"
                      :key="rol.id"
                      :class="['role-pill', getRolBadgeClass(rol.nombre)]"
                    >{{ rol.nombre }}</span>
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
            <h3 class="form-card-title">{{ editandoIntegranteId ? 'Editar Integrante' : 'Añadir Integrante' }}</h3>
          </div>

          <p class="form-card-desc">
            Asigne a cada integrante uno o varios roles y defina su nivel de permiso en el proyecto.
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
              <label>Usuario</label>
              <input
                v-model.trim="formIntegrante.nombreUsuario"
                list="usuarios-integrante"
                type="text"
                placeholder="Escribe el nombre del usuario"
                autocomplete="off"
                :disabled="Boolean(editandoIntegranteId)"
                required
              >
              <datalist id="usuarios-integrante">
                <option v-for="usuario in sugerenciasIntegrante" :key="usuario.id" :value="usuario.valor" />
              </datalist>
            </div>

            <div class="field-group">
              <label>Roles de proyecto (puedes seleccionar varios)</label>
              <div class="role-options">
                <label v-for="rol in rolesProyecto" :key="rol.id" class="role-checkbox">
                  <input v-model="formIntegrante.idsRoles" type="checkbox" :value="rol.id">
                  <span>{{ rol.nombre }}</span>
                </label>
              </div>
            </div>

            <div class="field-group">
              <label>Permiso</label>
              <select v-model="formIntegrante.permiso">
                <option value="LECTURA">Solo lectura</option>
                <option value="EDITOR">Editor</option>
                <option value="COMENTARIO">Comentador</option>
              </select>
            </div>

            <div v-if="mensajeErrorIntegrante" class="dashboard-message error-message" role="alert">
              {{ mensajeErrorIntegrante }}
            </div>
            <div v-if="mensajeExitoIntegrante" class="dashboard-message success-message" role="status">
              {{ mensajeExitoIntegrante }}
            </div>

            <div class="form-buttons">
              <button type="button" class="btn-discard" @click="limpiarFormIntegrante">
                {{ editandoIntegranteId ? 'Cancelar edición' : 'Descartar' }}
              </button>
              <button
                type="submit"
                class="btn-submit"
                :disabled="proyectos.length === 0 || !idUsuarioIntegrante"
              >
                {{ editandoIntegranteId ? 'Guardar roles' : 'Registrar' }}
              </button>
            </div>
          </form>
        </section>
      </div>

    </main>

    <div v-if="mostrarModalProyecto" class="modal-backdrop" @click.self="cerrarModalProyecto">
      <div
        class="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="project-modal-title"
      >
        <h3 id="project-modal-title" class="modal-title">
          {{ proyectoPendiente ? 'Completar asignación de integrante' : 'Crear Nuevo Proyecto' }}
        </h3>
        <p v-if="mensajeError" class="project-form-error" role="alert">
          {{ mensajeError }}
        </p>
        <p v-if="cargandoOpcionesProyecto" class="project-form-hint">
          Cargando integrantes y roles disponibles...
        </p>
        <p v-else-if="usuariosProyecto.length === 0" class="project-form-hint">
          No hay integrantes registrados. Crea primero una cuenta desde Gestión de usuarios.
        </p>
        <p v-else-if="rolesProyecto.length === 0" class="project-form-hint">
          No hay roles de proyecto disponibles.
        </p>
        <p v-else-if="cursosProyecto.length === 0" class="project-form-hint">
          No hay cursos disponibles para asociar al proyecto.
        </p>
        <form class="member-form" @submit.prevent="handleCrearProyecto">
          <div class="field-group">
            <label>Nombre del Proyecto</label>
            <input
              v-model="formProyecto.nombre"
              type="text"
              placeholder="Nombre del proyecto"
              :disabled="Boolean(proyectoPendiente)"
              required
            />
          </div>
          <div class="field-group">
            <label>Descripción (opcional)</label>
            <input
              v-model="formProyecto.descripcion"
              type="text"
              placeholder="Describe brevemente el proyecto"
              :disabled="Boolean(proyectoPendiente)"
            />
          </div>
          <div class="field-group">
            <label>Curso asociado</label>
            <select
              v-model="formProyecto.idCurso"
              :disabled="Boolean(proyectoPendiente) || cargandoOpcionesProyecto || cursosProyecto.length === 0"
              required
            >
              <option value="" disabled>Selecciona un curso</option>
              <option v-for="curso in cursosProyecto" :key="curso.id" :value="curso.id">
                {{ curso.nombre }} · {{ curso.semestre }}
              </option>
            </select>
          </div>
          <div class="field-group">
            <label>Fase inicial</label>
            <select
              v-model="formProyecto.faseActual"
              :disabled="Boolean(proyectoPendiente)"
              required
            >
              <option v-for="fase in FASES_PROYECTO" :key="fase" :value="fase">
                {{ fase }}
              </option>
            </select>
          </div>
          <div class="field-group">
            <label>Integrante inicial</label>
            <input
              v-model.trim="formProyecto.nombreUsuario"
              list="usuarios-proyecto"
              type="text"
              placeholder="Escribe el nombre del usuario"
              autocomplete="off"
              :disabled="cargandoOpcionesProyecto || usuariosProyecto.length === 0"
              required
            >
            <datalist id="usuarios-proyecto">
              <option v-for="usuario in sugerenciasProyecto" :key="usuario.id" :value="usuario.valor" />
            </datalist>
          </div>
          <div class="field-group">
            <label>Roles en el proyecto (puedes seleccionar varios)</label>
            <div class="role-options">
              <label v-for="rol in rolesProyecto" :key="rol.id" class="role-checkbox">
                <input
                  v-model="formProyecto.idsRoles"
                  type="checkbox"
                  :value="rol.id"
                  :disabled="cargandoOpcionesProyecto"
                >
                <span>{{ rol.nombre }}</span>
              </label>
            </div>
          </div>
          <div class="field-group">
            <label>Permiso</label>
            <select v-model="formProyecto.permiso">
              <option value="LECTURA">Solo lectura</option>
              <option value="COMENTARIO">Comentador</option>
              <option value="EDITOR">Editor</option>
            </select>
          </div>
          <div class="form-buttons">
            <button
              type="button"
              class="btn-discard"
              :disabled="guardandoProyecto"
              @click="cerrarModalProyecto"
            >
              Cancelar
            </button>
            <button
              type="submit"
              class="btn-submit"
              :disabled="
                guardandoProyecto ||
                cargandoOpcionesProyecto ||
                usuariosProyecto.length === 0 ||
                rolesProyecto.length === 0 ||
                cursosProyecto.length === 0
              "
            >
              {{
                guardandoProyecto
                  ? 'Guardando...'
                  : proyectoPendiente
                    ? 'Reintentar asignación'
                    : 'Crear proyecto'
              }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <div
      v-if="proyectoEnEdicion"
      class="modal-backdrop"
      @click.self="cerrarEdicionProyecto"
    >
      <section
        class="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-project-title"
      >
        <h3 id="edit-project-title" class="modal-title">Editar proyecto</h3>
        <p v-if="mensajeError" class="project-form-error" role="alert">
          {{ mensajeError }}
        </p>
        <form class="member-form" @submit.prevent="guardarEdicionProyecto">
          <div class="field-group">
            <label for="edit-project-name">Nombre</label>
            <input
              id="edit-project-name"
              v-model.trim="formEdicionProyecto.nombre"
              type="text"
              maxlength="150"
              required
            >
          </div>
          <div class="field-group">
            <label for="edit-project-description">Descripción</label>
            <input
              id="edit-project-description"
              v-model="formEdicionProyecto.descripcion"
              type="text"
              maxlength="1000"
            >
          </div>
          <div class="field-group">
            <label for="edit-project-course">Curso</label>
            <select id="edit-project-course" v-model="formEdicionProyecto.idCurso" required>
              <option value="" disabled>Selecciona un curso</option>
              <option v-for="curso in cursosProyecto" :key="curso.id" :value="curso.id">
                {{ curso.nombre }} · {{ curso.semestre }}
              </option>
            </select>
          </div>
          <div class="field-group">
            <label for="edit-project-phase">Fase actual</label>
            <select
              id="edit-project-phase"
              v-model="formEdicionProyecto.faseActual"
              required
            >
              <option v-for="fase in FASES_PROYECTO" :key="fase" :value="fase">
                {{ fase }}
              </option>
            </select>
          </div>
          <div class="form-buttons">
            <button
              type="button"
              class="btn-discard"
              :disabled="guardandoEdicionProyecto"
              @click="cerrarEdicionProyecto"
            >
              Cancelar
            </button>
            <button type="submit" class="btn-submit" :disabled="guardandoEdicionProyecto">
              {{ guardandoEdicionProyecto ? 'Guardando...' : 'Guardar cambios' }}
            </button>
          </div>
        </form>
      </section>
    </div>

    <div
      v-if="proyectoAEliminar"
      class="modal-backdrop"
      @click.self="cerrarConfirmacionEliminar"
    >
      <div
        class="modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-project-title"
      >
        <h3 id="delete-project-title" class="modal-title">Eliminar proyecto</h3>
        <p class="project-form-hint">
          ¿Estás seguro de que deseas eliminar
          <strong>{{ proyectoAEliminar.nombre }}</strong>?
        </p>
        <div class="form-buttons">
          <button
            type="button"
            class="btn-delete-confirm"
            :disabled="confirmandoEliminacion"
            @click="confirmarEliminarProyecto"
          >
            {{ confirmandoEliminacion ? 'Eliminando...' : 'Sí, eliminar' }}
          </button>
          <button
            type="button"
            class="btn-discard"
            :disabled="confirmandoEliminacion"
            @click="cerrarConfirmacionEliminar"
          >
            No, cancelar
          </button>
        </div>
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

.link-button {
  border: 0;
  background: transparent;
  color: #0d9488;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  padding: 4px 6px;
}

.link-button:hover {
  text-decoration: underline;
}

.role-options {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px 12px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  background: #f8fafc;
}

.field-group .role-checkbox {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #334155;
  font-size: 0.82rem;
  font-weight: 500;
}

.role-checkbox input {
  width: 16px;
  height: 16px;
  flex: 0 0 16px;
  margin: 0;
  padding: 0;
  border: 0;
  accent-color: #008779;
}

.role-checkbox span {
  line-height: 1.35;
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

.btn-delete-confirm {
  background-color: #932626;
  color: #ffffff;
  border: none;
  padding: 10px;
  border-radius: 8px;
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
}

.btn-delete-confirm:hover {
  background-color: #ad3939;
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
  width: min(100%, 460px);
  border: 1px solid #e2e8f0;
}

.project-form-error,
.project-form-hint {
  margin: 0 0 14px;
  border-radius: 8px;
  padding: 10px 12px;
  font-size: 0.8rem;
  line-height: 1.45;
}

.project-form-error {
  border: 1px solid #fecaca;
  background: #fef2f2;
  color: #b91c1c;
}

.project-form-hint {
  border: 1px solid #bae6fd;
  background: #f0f9ff;
  color: #075985;
}

.btn-discard:disabled,
.btn-submit:disabled,
.btn-delete-confirm:disabled {
  cursor: wait;
  opacity: 0.65;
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
