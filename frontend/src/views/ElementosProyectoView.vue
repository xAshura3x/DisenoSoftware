<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import AppSidebar from '@/components/AppSidebar.vue'
import AccionesElemento from '@/components/AccionesElemento.vue'
import IconoAlarmaElemento from '@/components/IconoAlarmaElemento.vue'
import LoadingSpinner from '@/components/LoadingSpinner.vue'
import { useAuthStore } from '@/stores/auth.store'
import {
  actualizarElementoApi,
  crearElementoApi,
  eliminarElementoApi,
  obtenerElementosApi,
  type CasoPruebaItem,
  type EstadoCasoPrueba,
  type EstadoRequisito,
  type HitoItem,
  type ModuloItem,
  type PermisoElemento,
  type PrioridadRequisito,
  type RequisitoItem,
  type RequisitoUsuarioItem,
  type TipoElemento,
  type TipoRequisito,
  type TipoUsuarioItem,
} from '@/services/elementos'

const route = useRoute()
const authStore = useAuthStore()

const idProyecto = computed(() => String(route.params.id))
const esAdministrador = computed(() => authStore.usuario?.esAdministrador === true)

const cargando = ref(true)
const mensajeError = ref('')
const mensajeExito = ref('')

const nombreProyecto = ref('')
const puedeEditar = ref(false)
const permisos = ref<Record<TipoElemento, PermisoElemento>>({
  requisitos: { crear: false, editar: false, eliminar: false, camposEditables: [] },
  'requisitos-usuario': { crear: false, editar: false, eliminar: false, camposEditables: [] },
  modulos: { crear: false, editar: false, eliminar: false, camposEditables: [] },
  'casos-prueba': { crear: false, editar: false, eliminar: false, camposEditables: [] },
  hitos: { crear: false, editar: false, eliminar: false, camposEditables: [] },
  'tipos-usuario': { crear: false, editar: false, eliminar: false, camposEditables: [] },
})
const requisitos = ref<RequisitoItem[]>([])
const requisitosUsuario = ref<RequisitoUsuarioItem[]>([])
const modulos = ref<ModuloItem[]>([])
const casosPrueba = ref<CasoPruebaItem[]>([])
const hitos = ref<HitoItem[]>([])
const tiposUsuario = ref<TipoUsuarioItem[]>([])

const pestana = ref<TipoElemento>('requisitos')
const busqueda = ref('')
const filtroPrioridad = ref<'TODAS' | PrioridadRequisito>('TODAS')
const seleccionadoId = ref<string | null>(null)

const pestanas: { tipo: TipoElemento; titulo: string }[] = [
  { tipo: 'requisitos', titulo: 'Requisitos de software' },
  { tipo: 'requisitos-usuario', titulo: 'Requisitos de usuario' },
  { tipo: 'modulos', titulo: 'Módulos' },
  { tipo: 'casos-prueba', titulo: 'Casos de Prueba' },
  { tipo: 'hitos', titulo: 'Hitos' },
  { tipo: 'tipos-usuario', titulo: 'Tipos de Usuario' },
]

const etiquetas: Record<string, string> = {
  ALTA: 'Alta',
  MEDIA: 'Media',
  BAJA: 'Baja',
  FUNCIONAL: 'Funcional',
  NO_FUNCIONAL: 'No funcional',
  BORRADOR: 'Borrador',
  EN_REVISION: 'En revisión',
  APROBADO: 'Aprobado',
  EN_PROGRESO: 'En progreso',
  COMPLETADO: 'Completado',
  PENDIENTE: 'Pendiente',
  EXITOSO: 'Exitoso',
  FALLIDO: 'Fallido',
  ACTIVO: 'Activo',
}
const etiqueta = (valor: string) => etiquetas[valor] ?? valor

const clasePill = (valor: string) => {
  switch (valor) {
    case 'ALTA':
    case 'FALLIDO':
      return 'pill-red'
    case 'MEDIA':
    case 'EN_REVISION':
      return 'pill-yellow'
    case 'APROBADO':
    case 'EXITOSO':
    case 'COMPLETADO':
      return 'pill-green'
    case 'EN_PROGRESO':
      return 'pill-yellow'
    default:
      return 'pill-gray'
  }
}

const textoBusqueda = computed(() => busqueda.value.trim().toLowerCase())
const coincide = (...campos: (string | null | undefined)[]) =>
  textoBusqueda.value === '' ||
  campos.some((campo) => (campo ?? '').toLowerCase().includes(textoBusqueda.value))

const requisitosFiltrados = computed(() =>
  requisitos.value.filter(
    (r) =>
      (filtroPrioridad.value === 'TODAS' || r.prioridad === filtroPrioridad.value) &&
      coincide(r.codigo, r.nombre, r.descripcion, r.modulo?.nombre),
  ),
)
const modulosFiltrados = computed(() =>
  modulos.value.filter((m) => coincide(m.codigo, m.nombre, m.descripcion)),
)
const requisitosUsuarioFiltrados = computed(() =>
  requisitosUsuario.value.filter((r) =>
    coincide(
      r.codigo,
      r.nombre,
      r.descripcion,
      r.hito?.nombre,
      ...r.tiposUsuario.map((tipo) => tipo.nombre),
    ),
  ),
)
const casosFiltrados = computed(() =>
  casosPrueba.value.filter((c) => coincide(c.codigo, c.nombre, c.descripcion, c.requisito?.nombre)),
)
const hitosFiltrados = computed(() =>
  hitos.value.filter((h) => coincide(h.codigo, h.nombre, h.descripcion, h.estado)),
)
const tiposUsuarioFiltrados = computed(() =>
  tiposUsuario.value.filter((tipo) =>
    coincide(tipo.codigo, tipo.nombre, tipo.descripcion, tipo.muestraUsuarios),
  ),
)

const cantidades = computed<Record<TipoElemento, number>>(() => ({
  requisitos: requisitos.value.length,
  'requisitos-usuario': requisitosUsuario.value.length,
  modulos: modulos.value.length,
  'casos-prueba': casosPrueba.value.length,
  hitos: hitos.value.length,
  'tipos-usuario': tiposUsuario.value.length,
}))

const puedeCrear = (tipo: TipoElemento) => permisos.value[tipo].crear
const puedeEditarTipo = (tipo: TipoElemento) => permisos.value[tipo].editar
const puedeEliminar = (tipo: TipoElemento) => permisos.value[tipo].eliminar
const puedeAccionar = (tipo: TipoElemento) => puedeEditarTipo(tipo) || puedeEliminar(tipo)
const campoEditable = (campo: string) => {
  if (!editandoId.value) return true
  const campos = permisos.value[pestana.value].camposEditables
  return campos === null || campos.includes(campo)
}

const nombreElemento: Record<TipoElemento, string> = {
  requisitos: 'Requisito de software',
  'requisitos-usuario': 'Requisito de usuario',
  modulos: 'Módulo',
  'casos-prueba': 'Caso de prueba',
  hitos: 'Hito',
  'tipos-usuario': 'Tipo de usuario',
}

// ---------- Panel de asociación ----------

const requisitoSel = computed(() =>
  pestana.value === 'requisitos'
    ? (requisitos.value.find((r) => r.id === seleccionadoId.value) ?? null)
    : null,
)
const moduloSel = computed(() =>
  pestana.value === 'modulos'
    ? (modulos.value.find((m) => m.id === seleccionadoId.value) ?? null)
    : null,
)
const hitoSel = computed(() =>
  pestana.value === 'hitos'
    ? (hitos.value.find((h) => h.id === seleccionadoId.value) ?? null)
    : null,
)
const tipoUsuarioSel = computed(() =>
  pestana.value === 'tipos-usuario'
    ? (tiposUsuario.value.find((t) => t.id === seleccionadoId.value) ?? null)
    : null,
)
const requisitoUsuarioSel = computed(() =>
  pestana.value === 'requisitos-usuario'
    ? (requisitosUsuario.value.find((r) => r.id === seleccionadoId.value) ?? null)
    : null,
)
const casoSel = computed(() =>
  pestana.value === 'casos-prueba'
    ? (casosPrueba.value.find((c) => c.id === seleccionadoId.value) ?? null)
    : null,
)

const casosDelRequisito = computed(() =>
  requisitoSel.value
    ? casosPrueba.value.filter((c) => c.requisito?.id === requisitoSel.value?.id)
    : [],
)
const requisitosDelModulo = computed(() =>
  moduloSel.value ? requisitos.value.filter((r) => r.modulo?.id === moduloSel.value?.id) : [],
)
const requisitosDelHito = computed(() =>
  hitoSel.value ? requisitos.value.filter((r) => r.hito?.id === hitoSel.value?.id) : [],
)
const requisitosUsuarioDelHito = computed(() =>
  hitoSel.value ? requisitosUsuario.value.filter((r) => r.hito?.id === hitoSel.value?.id) : [],
)
const requisitosUsuarioDelTipo = computed(() =>
  tipoUsuarioSel.value
    ? requisitosUsuario.value.filter((r) =>
        r.tiposUsuario.some((tipo) => tipo.id === tipoUsuarioSel.value?.id),
      )
    : [],
)
const requisitoCompletoDelCaso = computed(() =>
  casoSel.value?.requisito
    ? (requisitos.value.find((r) => r.id === casoSel.value?.requisito?.id) ?? null)
    : null,
)
const hayPanel = computed(
  () =>
    !!(
      requisitoSel.value ||
      requisitoUsuarioSel.value ||
      moduloSel.value ||
      casoSel.value ||
      hitoSel.value ||
      tipoUsuarioSel.value
    ),
)

const cambiarPestana = (tipo: TipoElemento) => {
  pestana.value = tipo
  seleccionadoId.value = null
  busqueda.value = ''
}

// ---------- Carga de datos ----------

async function cargarDatos(): Promise<void> {
  cargando.value = true
  mensajeError.value = ''
  try {
    const datos = await obtenerElementosApi(idProyecto.value)
    nombreProyecto.value = datos.proyecto.nombre
    puedeEditar.value = datos.puedeEditar
    permisos.value = datos.permisos
    requisitos.value = datos.requisitos
    requisitosUsuario.value = datos.requisitosUsuario
    modulos.value = datos.modulos
    casosPrueba.value = datos.casosPrueba
    hitos.value = datos.hitos
    tiposUsuario.value = datos.tiposUsuario
  } catch (error) {
    mensajeError.value =
      error instanceof Error ? error.message : 'No se pudieron cargar los elementos del proyecto.'
  } finally {
    cargando.value = false
  }
}

async function recargarSinParpadeo(): Promise<void> {
  try {
    const datos = await obtenerElementosApi(idProyecto.value)
    puedeEditar.value = datos.puedeEditar
    permisos.value = datos.permisos
    requisitos.value = datos.requisitos
    requisitosUsuario.value = datos.requisitosUsuario
    modulos.value = datos.modulos
    casosPrueba.value = datos.casosPrueba
    hitos.value = datos.hitos
    tiposUsuario.value = datos.tiposUsuario
  } catch (error) {
    mensajeError.value =
      error instanceof Error ? error.message : 'No se pudo actualizar la información.'
  }
}

onMounted(cargarDatos)
watch(idProyecto, () => {
  seleccionadoId.value = null
  void cargarDatos()
})

// ---------- Formulario (crear / editar) ----------

const mostrarModal = ref(false)
const editandoId = ref<string | null>(null)
const guardando = ref(false)

const form = reactive({
  nombre: '',
  descripcion: '',
  tipo: 'FUNCIONAL' as TipoRequisito,
  prioridad: 'MEDIA' as PrioridadRequisito,
  estado: 'BORRADOR' as EstadoRequisito,
  idModulo: '',
  idHito: '',
  idTiposUsuario: [] as string[],
  fuente: '',
  costo: 0,
  estabilidad: '',
  resultadoEsperado: '',
  resultadoAceptable: '',
  resultadoOptimo: '',
  estadoCaso: 'PENDIENTE' as EstadoCasoPrueba,
  idRequisito: '',
  idTiposUsuarioCaso: [] as string[],
  fechaInicio: '',
  fechaFin: '',
  estadoHito: 'Activo',
  cantidadTipoUsuario: 0,
  muestraUsuarios: '',
})

function reiniciarFormulario(): void {
  const hoy = new Date().toISOString().slice(0, 10)
  form.nombre = ''
  form.descripcion = ''
  form.tipo = 'FUNCIONAL'
  form.prioridad = 'MEDIA'
  form.estado = 'BORRADOR'
  form.idModulo = ''
  form.idHito = ''
  form.idTiposUsuario = []
  form.fuente = ''
  form.costo = 0
  form.estabilidad = ''
  form.resultadoEsperado = ''
  form.resultadoAceptable = ''
  form.resultadoOptimo = ''
  form.estadoCaso = 'PENDIENTE'
  form.idRequisito = ''
  form.idTiposUsuarioCaso = []
  form.fechaInicio = hoy
  form.fechaFin = hoy
  form.estadoHito = 'Activo'
  form.cantidadTipoUsuario = 0
  form.muestraUsuarios = ''
}

function abrirCrear(): void {
  reiniciarFormulario()
  editandoId.value = null
  mensajeError.value = ''
  mostrarModal.value = true
}

function abrirEditar(
  item:
    | RequisitoItem
    | RequisitoUsuarioItem
    | ModuloItem
    | CasoPruebaItem
    | HitoItem
    | TipoUsuarioItem,
): void {
  reiniciarFormulario()
  editandoId.value = item.id
  form.nombre = item.nombre
  form.descripcion = item.descripcion ?? ''
  if (pestana.value === 'requisitos') {
    const r = item as RequisitoItem
    form.tipo = r.tipo
    form.prioridad = r.prioridad
    form.estado = r.estado
    form.idModulo = r.modulo?.id ?? ''
    form.idHito = r.hito?.id ?? ''
  } else if (pestana.value === 'requisitos-usuario') {
    const r = item as RequisitoUsuarioItem
    form.tipo = r.tipo as TipoRequisito
    form.prioridad = r.prioridad as PrioridadRequisito
    form.estado = r.estado as EstadoRequisito
    form.fuente = r.fuente
    form.costo = r.costo
    form.estabilidad = r.estabilidad
    form.idHito = r.hito?.id ?? ''
    form.idTiposUsuario = r.tiposUsuario.map((tipo) => tipo.id)
  } else if (pestana.value === 'casos-prueba') {
    const c = item as CasoPruebaItem
    form.resultadoEsperado = c.resultadoEsperado ?? ''
    form.resultadoAceptable = c.resultadoAceptable
    form.resultadoOptimo = c.resultadoOptimo
    form.estadoCaso = c.estado
    form.idRequisito = c.requisito?.id ?? ''
    form.idTiposUsuarioCaso = c.tiposUsuario.map((tipo) => tipo.id)
  } else if (pestana.value === 'hitos') {
    const h = item as HitoItem
    form.fechaInicio = h.fechaInicio
    form.fechaFin = h.fechaFin
    form.estadoHito = h.estado
  } else if (pestana.value === 'tipos-usuario') {
    const tipo = item as TipoUsuarioItem
    form.cantidadTipoUsuario = tipo.cantidad
    form.muestraUsuarios = tipo.muestraUsuarios
  }
  mensajeError.value = ''
  mostrarModal.value = true
}

function construirPayload(): Record<string, unknown> {
  const base = { nombre: form.nombre.trim(), descripcion: form.descripcion.trim() || null }
  if (pestana.value === 'requisitos') {
    return {
      ...base,
      tipo: form.tipo,
      prioridad: form.prioridad,
      estado: form.estado,
      idModulo: form.idModulo || null,
      idHito: form.idHito || null,
    }
  }
  if (pestana.value === 'requisitos-usuario') {
    return {
      ...base,
      tipo: form.tipo,
      prioridad: form.prioridad,
      estado: form.estado,
      fuente: form.fuente.trim() || 'Manual',
      costo: Number(form.costo),
      estabilidad: form.estabilidad.trim() || 'Sin definir',
      idHito: form.idHito || null,
      idTiposUsuario: form.idTiposUsuario,
    }
  }
  if (pestana.value === 'casos-prueba') {
    return {
      ...base,
      resultadoEsperado: form.resultadoEsperado.trim() || null,
      resultadoAceptable: form.resultadoAceptable.trim(),
      resultadoOptimo: form.resultadoOptimo.trim(),
      estado: form.estadoCaso,
      idRequisito: form.idRequisito || null,
      idTiposUsuario: form.idTiposUsuarioCaso,
    }
  }
  if (pestana.value === 'hitos') {
    return {
      ...base,
      fechaInicio: form.fechaInicio,
      fechaFin: form.fechaFin,
      estado: form.estadoHito.trim(),
    }
  }
  if (pestana.value === 'tipos-usuario') {
    return {
      ...base,
      cantidad: Number(form.cantidadTipoUsuario),
      muestraUsuarios: form.muestraUsuarios.trim(),
    }
  }
  return base
}

async function guardarElemento(): Promise<void> {
  if (guardando.value) return
  guardando.value = true
  mensajeError.value = ''
  mensajeExito.value = ''
  const tipo = pestana.value
  try {
    if (editandoId.value ? !puedeEditarTipo(tipo) : !puedeCrear(tipo)) {
      throw new Error('Tu rol o permiso no permite modificar este elemento.')
    }
    let payload = construirPayload()
    const camposEditables = permisos.value[tipo].camposEditables
    if (editandoId.value && camposEditables !== null) {
      payload = Object.fromEntries(
        Object.entries(payload).filter(([campo]) => camposEditables.includes(campo)),
      )
    }
    if (editandoId.value) {
      await actualizarElementoApi(idProyecto.value, tipo, editandoId.value, payload)
      mensajeExito.value = `${nombreElemento[tipo]} actualizado correctamente.`
    } else {
      await crearElementoApi(idProyecto.value, tipo, payload)
      mensajeExito.value = `${nombreElemento[tipo]} creado correctamente.`
    }
    mostrarModal.value = false
    await recargarSinParpadeo()
  } catch (error) {
    mensajeError.value =
      error instanceof Error ? error.message : 'No se pudo guardar el elemento. Intenta nuevamente.'
  } finally {
    guardando.value = false
  }
}

async function eliminarElemento(
  item:
    | RequisitoItem
    | RequisitoUsuarioItem
    | ModuloItem
    | CasoPruebaItem
    | HitoItem
    | TipoUsuarioItem,
): Promise<void> {
  const tipo = pestana.value
  if (!puedeEliminar(tipo)) {
    mensajeError.value = 'Tu rol o permiso no permite eliminar este elemento.'
    return
  }
  const aviso =
    tipo === 'modulos'
    ? 'Sus requisitos de software quedarán sin módulo.'
      : tipo === 'requisitos'
      ? 'Sus casos de prueba quedarán sin requisito de software.'
        : tipo === 'hitos'
        ? 'Los requisitos de software vinculados quedarán sin hito.'
          : tipo === 'tipos-usuario'
          ? 'Se eliminarán sus asociaciones con requisitos de usuario y casos de prueba.'
            : ''
  if (!window.confirm(`¿Eliminar ${item.codigo} · ${item.nombre}? ${aviso}`.trim())) return

  mensajeError.value = ''
  mensajeExito.value = ''
  try {
    await eliminarElementoApi(idProyecto.value, tipo, item.id)
    if (seleccionadoId.value === item.id) seleccionadoId.value = null
    mensajeExito.value = `${nombreElemento[tipo]} eliminado correctamente.`
    await recargarSinParpadeo()
  } catch (error) {
    mensajeError.value =
      error instanceof Error ? error.message : 'No se pudo eliminar el elemento.'
  }
}

const tituloModal = computed(
  () => `${editandoId.value ? 'Editar' : 'Nuevo'} ${nombreElemento[pestana.value].toLowerCase()}`,
)
</script>

<template>
  <div v-if="cargando" class="elementos-state">
    <LoadingSpinner mensaje="Cargando elementos del proyecto..." />
  </div>

  <div v-else-if="mensajeError && !nombreProyecto" class="elementos-state elementos-error" role="alert">
    {{ mensajeError }}
    <div class="error-actions">
      <button type="button" @click="cargarDatos">Reintentar</button>
      <RouterLink :to="esAdministrador ? '/dashboard' : '/proyectos'">
        {{ esAdministrador ? 'Volver al dashboard' : 'Volver a proyectos' }}
      </RouterLink>
    </div>
  </div>

  <div v-else class="workspace-wrapper">
    <AppSidebar :es-administrador="esAdministrador" />

    <main class="workspace-main">
      <div v-if="mensajeError" class="message error-message" role="alert">
        {{ mensajeError }}
        <button type="button" aria-label="Cerrar mensaje" @click="mensajeError = ''">×</button>
      </div>
      <div v-if="mensajeExito" class="message success-message" role="status">
        {{ mensajeExito }}
        <button type="button" aria-label="Cerrar mensaje" @click="mensajeExito = ''">×</button>
      </div>

      <nav class="breadcrumb" aria-label="Ubicación">
        <RouterLink :to="esAdministrador ? '/dashboard' : '/proyectos'">
          {{ esAdministrador ? 'Dashboard' : 'Proyectos' }}
        </RouterLink>
        <span>›</span>
        <strong>{{ nombreProyecto }}</strong>
        <template v-if="!esAdministrador">
          <span>›</span>
          <strong>Elementos</strong>
        </template>
      </nav>

      <header>
        <h1 class="page-title">Elementos del Proyecto: {{ nombreProyecto }}</h1>
        <p class="page-subtitle">
          Administre requisitos de software y de usuario, módulos, hitos, tipos de usuario y casos de prueba.
          <template v-if="!puedeEditar">Tienes acceso de solo lectura.</template>
        </p>
      </header>

      <div class="tabs" role="tablist">
        <button
          v-for="p in pestanas"
          :key="p.tipo"
          type="button"
          role="tab"
          class="tab"
          :class="{ active: pestana === p.tipo }"
          :aria-selected="pestana === p.tipo"
          @click="cambiarPestana(p.tipo)"
        >
          {{ p.titulo }} <span class="tab-count">{{ cantidades[p.tipo] }}</span>
        </button>
      </div>

      <div class="content-grid">
        <section class="table-card">
          <div class="toolbar">
            <input
              v-model="busqueda"
              type="text"
              class="search-input"
              :placeholder="`Filtrar ${pestanas.find((p) => p.tipo === pestana)?.titulo.toLowerCase()}...`"
            />
            <select v-if="pestana === 'requisitos'" v-model="filtroPrioridad" class="filter-select">
              <option value="TODAS">Todas las prioridades</option>
              <option value="ALTA">Prioridad: Alta</option>
              <option value="MEDIA">Prioridad: Media</option>
              <option value="BAJA">Prioridad: Baja</option>
            </select>
            <button v-if="puedeCrear(pestana)" type="button" class="btn-primary" @click="abrirCrear">
              + Nuevo {{ nombreElemento[pestana].toLowerCase() }}
            </button>
          </div>

          <!-- Requisitos -->
          <template v-if="pestana === 'requisitos'">
            <p v-if="requisitosFiltrados.length === 0" class="empty-box">
              {{ requisitos.length === 0 ? 'Aún no hay requisitos de software en este proyecto.' : 'Ningún requisito de software coincide con el filtro.' }}
            </p>
            <div v-else class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Requisito de software</th>
                    <th>Prioridad</th>
                    <th>Módulo asociado</th>
                    <th>Estado</th>
                    <th v-if="puedeAccionar('requisitos')" class="text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="r in requisitosFiltrados"
                    :key="r.id"
                    :class="{ selected: r.id === seleccionadoId }"
                    @click="seleccionadoId = r.id"
                  >
                    <td class="col-code">{{ r.codigo }}</td>
                    <td>
                      <div class="col-title">{{ r.nombre }}</div>
                      <div class="col-sub">{{ etiqueta(r.tipo) }}</div>
                      <div v-if="r.descripcion || r.alarmas.length > 0" class="element-description-alert">
                        <span class="col-sub">{{ r.descripcion || 'Sin descripción' }}</span>
                        <IconoAlarmaElemento :alarmas="r.alarmas" />
                      </div>
                    </td>
                    <td><span :class="['pill', clasePill(r.prioridad)]">{{ etiqueta(r.prioridad) }}</span></td>
                    <td class="col-muted">{{ r.modulo ? r.modulo.nombre : 'Sin módulo' }}</td>
                    <td><span :class="['pill', clasePill(r.estado)]">{{ etiqueta(r.estado) }}</span></td>
                    <td v-if="puedeAccionar('requisitos')" class="col-actions" @click.stop>
                      <AccionesElemento
                        :puede-editar="puedeEditarTipo('requisitos')"
                        :puede-eliminar="puedeEliminar('requisitos')"
                        nombre="requisito de software"
                        @editar="abrirEditar(r)"
                        @eliminar="eliminarElemento(r)"
                      />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>

          <!-- Requisitos de usuario -->
          <template v-else-if="pestana === 'requisitos-usuario'">
            <p v-if="requisitosUsuarioFiltrados.length === 0" class="empty-box">
              {{ requisitosUsuario.length === 0 ? 'Aún no hay requisitos de usuario en este proyecto.' : 'Ningún requisito de usuario coincide con el filtro.' }}
            </p>
            <div v-else class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Requisito de usuario</th>
                    <th>Tipos de usuario</th>
                    <th>Hito</th>
                    <th>Prioridad</th>
                    <th v-if="puedeAccionar('requisitos-usuario')" class="text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="r in requisitosUsuarioFiltrados"
                    :key="r.id"
                    :class="{ selected: r.id === seleccionadoId }"
                    @click="seleccionadoId = r.id"
                  >
                    <td class="col-code">{{ r.codigo }}</td>
                    <td>
                      <div class="col-title">{{ r.nombre }}</div>
                      <div class="col-sub">{{ etiqueta(r.tipo) }}</div>
                    </td>
                    <td class="col-muted">
                      {{ r.tiposUsuario.map((tipo) => tipo.nombre).join(', ') || 'Sin tipos asociados' }}
                    </td>
                    <td class="col-muted">{{ r.hito?.nombre || 'Sin hito' }}</td>
                    <td><span :class="['pill', clasePill(r.prioridad)]">{{ etiqueta(r.prioridad) }}</span></td>
                    <td v-if="puedeAccionar('requisitos-usuario')" class="col-actions" @click.stop>
                      <AccionesElemento
                        :puede-editar="puedeEditarTipo('requisitos-usuario')"
                        :puede-eliminar="puedeEliminar('requisitos-usuario')"
                        nombre="requisito de usuario"
                        @editar="abrirEditar(r)"
                        @eliminar="eliminarElemento(r)"
                      />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>

          <!-- Módulos -->
          <template v-else-if="pestana === 'modulos'">
            <p v-if="modulosFiltrados.length === 0" class="empty-box">
              {{ modulos.length === 0 ? 'Aún no hay módulos en este proyecto.' : 'Ningún módulo coincide con el filtro.' }}
            </p>
            <div v-else class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Módulo</th>
                    <th>Descripción</th>
                    <th>Requisitos de software</th>
                    <th v-if="puedeAccionar('modulos')" class="text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="m in modulosFiltrados"
                    :key="m.id"
                    :class="{ selected: m.id === seleccionadoId }"
                    @click="seleccionadoId = m.id"
                  >
                    <td class="col-code">{{ m.codigo }}</td>
                    <td class="col-title">{{ m.nombre }}</td>
                    <td class="col-muted">{{ m.descripcion || '—' }}</td>
                    <td class="col-muted">{{ requisitos.filter((r) => r.modulo?.id === m.id).length }}</td>
                    <td v-if="puedeAccionar('modulos')" class="col-actions" @click.stop>
                      <AccionesElemento
                        :puede-editar="puedeEditarTipo('modulos')"
                        :puede-eliminar="puedeEliminar('modulos')"
                        nombre="módulo"
                        @editar="abrirEditar(m)"
                        @eliminar="eliminarElemento(m)"
                      />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>

          <!-- Casos de prueba -->
          <template v-else-if="pestana === 'casos-prueba'">
            <p v-if="casosFiltrados.length === 0" class="empty-box">
              {{ casosPrueba.length === 0 ? 'Aún no hay casos de prueba en este proyecto.' : 'Ningún caso de prueba coincide con el filtro.' }}
            </p>
            <div v-else class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Caso de prueba</th>
                    <th>Requisito de software asociado</th>
                    <th>Tipos de usuario</th>
                    <th>Estado</th>
                    <th v-if="puedeAccionar('casos-prueba')" class="text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="c in casosFiltrados"
                    :key="c.id"
                    :class="{ selected: c.id === seleccionadoId }"
                    @click="seleccionadoId = c.id"
                  >
                    <td class="col-code">{{ c.codigo }}</td>
                    <td class="col-title">{{ c.nombre }}</td>
                    <td class="col-muted">{{ c.requisito ? `${c.requisito.codigo} · ${c.requisito.nombre}` : 'Sin requisito' }}</td>
                    <td class="col-muted">{{ c.tiposUsuario.map((tipo) => tipo.nombre).join(', ') || 'Sin tipos asociados' }}</td>
                    <td><span :class="['pill', clasePill(c.estado)]">{{ etiqueta(c.estado) }}</span></td>
                    <td v-if="puedeAccionar('casos-prueba')" class="col-actions" @click.stop>
                      <AccionesElemento
                        :puede-editar="puedeEditarTipo('casos-prueba')"
                        :puede-eliminar="puedeEliminar('casos-prueba')"
                        nombre="caso de prueba"
                        @editar="abrirEditar(c)"
                        @eliminar="eliminarElemento(c)"
                      />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>

          <!-- Hitos -->
          <template v-else-if="pestana === 'hitos'">
            <p v-if="hitosFiltrados.length === 0" class="empty-box">
              {{ hitos.length === 0 ? 'Aún no hay hitos en este proyecto.' : 'Ningún hito coincide con el filtro.' }}
            </p>
            <div v-else class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Hito</th>
                    <th>Inicio</th>
                    <th>Fin</th>
                    <th>Estado</th>
                    <th v-if="puedeAccionar('hitos')" class="text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="h in hitosFiltrados"
                    :key="h.id"
                    :class="{ selected: h.id === seleccionadoId }"
                    @click="seleccionadoId = h.id"
                  >
                    <td class="col-code">{{ h.codigo }}</td>
                    <td>
                      <div class="col-title">{{ h.nombre }}</div>
                      <div class="col-sub">{{ h.descripcion || 'Sin descripción' }}</div>
                    </td>
                    <td class="col-muted">{{ h.fechaInicio }}</td>
                    <td class="col-muted">{{ h.fechaFin }}</td>
                    <td><span :class="['pill', clasePill(h.estado.toUpperCase())]">{{ etiqueta(h.estado.toUpperCase()) }}</span></td>
                    <td v-if="puedeAccionar('hitos')" class="col-actions" @click.stop>
                      <AccionesElemento
                        :puede-editar="puedeEditarTipo('hitos')"
                        :puede-eliminar="puedeEliminar('hitos')"
                        nombre="hito"
                        @editar="abrirEditar(h)"
                        @eliminar="eliminarElemento(h)"
                      />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>

          <!-- Tipos de usuario -->
          <template v-else>
            <p v-if="tiposUsuarioFiltrados.length === 0" class="empty-box">
              {{ tiposUsuario.length === 0 ? 'Aún no hay tipos de usuario en este proyecto.' : 'Ningún tipo coincide con el filtro.' }}
            </p>
            <div v-else class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Tipo de usuario</th>
                    <th>Cantidad</th>
                    <th>Muestra de usuarios</th>
                    <th v-if="puedeAccionar('tipos-usuario')" class="text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="tipo in tiposUsuarioFiltrados"
                    :key="tipo.id"
                    :class="{ selected: tipo.id === seleccionadoId }"
                    @click="seleccionadoId = tipo.id"
                  >
                    <td class="col-code">{{ tipo.codigo }}</td>
                    <td>
                      <div class="col-title">{{ tipo.nombre }}</div>
                      <div class="col-sub">{{ tipo.descripcion || 'Sin descripción' }}</div>
                    </td>
                    <td class="col-muted">{{ tipo.cantidad }}</td>
                    <td class="col-muted">{{ tipo.muestraUsuarios || '—' }}</td>
                    <td v-if="puedeAccionar('tipos-usuario')" class="col-actions" @click.stop>
                      <AccionesElemento
                        :puede-editar="puedeEditarTipo('tipos-usuario')"
                        :puede-eliminar="puedeEliminar('tipos-usuario')"
                        nombre="tipo de usuario"
                        @editar="abrirEditar(tipo)"
                        @eliminar="eliminarElemento(tipo)"
                      />
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>
        </section>

        <aside class="side-card">
          <p v-if="!hayPanel" class="side-empty">
            Selecciona un elemento de la tabla para ver sus asociaciones.
          </p>

          <!-- Requisito seleccionado -->
          <template v-if="requisitoSel">
            <div class="side-header">
              <span class="code-chip">{{ requisitoSel.codigo }}</span>
              <h3>Requisito de software</h3>
            </div>
            <p class="side-text">
              {{ requisitoSel.nombre }}
            </p>
            <p
              v-if="requisitoSel.descripcion || requisitoSel.alarmas.length > 0"
              class="side-detail element-description-alert"
            >
              <span>{{ requisitoSel.descripcion || 'Sin descripción' }}</span>
              <IconoAlarmaElemento :alarmas="requisitoSel.alarmas" />
            </p>

            <div class="side-block">
              <span class="side-label">Módulo vinculado</span>
              <p v-if="requisitoSel.modulo" class="side-item">
                <strong>{{ requisitoSel.modulo.codigo }}</strong> {{ requisitoSel.modulo.nombre }}
              </p>
              <p v-else class="side-none">Sin módulo asignado</p>
            </div>

            <div class="side-block">
              <span class="side-label">Hito vinculado</span>
              <p v-if="requisitoSel.hito" class="side-item">
                <strong>{{ requisitoSel.hito.codigo }}</strong> {{ requisitoSel.hito.nombre }}
              </p>
              <p v-else class="side-none">Sin hito asignado</p>
            </div>

            <div class="side-block">
              <span class="side-label">Casos de prueba asociados</span>
              <p v-for="c in casosDelRequisito" :key="c.id" class="side-item">
                <strong>{{ c.codigo }}</strong> {{ c.nombre }}
                <span :class="['pill', clasePill(c.estado)]">{{ etiqueta(c.estado) }}</span>
              </p>
              <p v-if="casosDelRequisito.length === 0" class="side-none">Sin casos de prueba</p>
            </div>

            <button v-if="puedeEditarTipo('requisitos')" type="button" class="btn-secondary" @click="abrirEditar(requisitoSel)">
              Editar asociaciones
            </button>
          </template>

          <!-- Requisito de usuario seleccionado -->
          <template v-else-if="requisitoUsuarioSel">
            <div class="side-header">
              <span class="code-chip">{{ requisitoUsuarioSel.codigo }}</span>
              <h3>Requisito de usuario</h3>
            </div>
            <p class="side-text">{{ requisitoUsuarioSel.nombre }}</p>
            <p v-if="requisitoUsuarioSel.descripcion" class="side-detail">
              {{ requisitoUsuarioSel.descripcion }}
            </p>
            <div class="side-block">
              <span class="side-label">Hito vinculado</span>
              <p v-if="requisitoUsuarioSel.hito" class="side-item">
                <strong>{{ requisitoUsuarioSel.hito.codigo }}</strong> {{ requisitoUsuarioSel.hito.nombre }}
              </p>
              <p v-else class="side-none">Sin hito asignado</p>
            </div>
            <div class="side-block">
              <span class="side-label">Tipos de usuario</span>
              <p v-for="tipo in requisitoUsuarioSel.tiposUsuario" :key="tipo.id" class="side-item">
                <strong>{{ tipo.codigo }}</strong> {{ tipo.nombre }}
              </p>
              <p v-if="requisitoUsuarioSel.tiposUsuario.length === 0" class="side-none">
                Sin tipos de usuario asociados
              </p>
            </div>
            <button v-if="puedeEditarTipo('requisitos-usuario')" type="button" class="btn-secondary" @click="abrirEditar(requisitoUsuarioSel)">
              Editar requisito de usuario
            </button>
          </template>

          <!-- Módulo seleccionado -->
          <template v-else-if="moduloSel">
            <div class="side-header">
              <span class="code-chip">{{ moduloSel.codigo }}</span>
              <h3>Asociación del Elemento</h3>
            </div>
            <p class="side-text">{{ moduloSel.nombre }}</p>
            <p v-if="moduloSel.descripcion" class="side-detail">{{ moduloSel.descripcion }}</p>

            <div class="side-block">
              <span class="side-label">Requisitos de software del módulo</span>
              <p v-for="r in requisitosDelModulo" :key="r.id" class="side-item">
                <strong>{{ r.codigo }}</strong> {{ r.nombre }}
                <span v-if="r.descripcion || r.alarmas.length > 0" class="side-related-description">
                  {{ r.descripcion || 'Sin descripción' }}
                  <IconoAlarmaElemento :alarmas="r.alarmas" />
                </span>
              </p>
              <p v-if="requisitosDelModulo.length === 0" class="side-none">Sin requisitos de software asociados</p>
            </div>

            <button v-if="puedeEditarTipo('modulos')" type="button" class="btn-secondary" @click="abrirEditar(moduloSel)">
              Editar módulo
            </button>
          </template>

          <!-- Caso de prueba seleccionado -->
          <template v-else-if="casoSel">
            <div class="side-header">
              <span class="code-chip">{{ casoSel.codigo }}</span>
              <h3>Asociación del Elemento</h3>
            </div>
            <p class="side-text">{{ casoSel.nombre }}</p>
            <p v-if="casoSel.descripcion" class="side-detail">{{ casoSel.descripcion }}</p>

            <div class="side-block">
              <span class="side-label">Resultado esperado</span>
              <p v-if="casoSel.resultadoEsperado" class="side-item">{{ casoSel.resultadoEsperado }}</p>
              <p v-else class="side-none">Sin resultado esperado</p>
            </div>

            <div class="side-block">
              <span class="side-label">Requisito de software vinculado</span>
              <p v-if="requisitoCompletoDelCaso" class="side-item">
                <strong>{{ requisitoCompletoDelCaso.codigo }}</strong>
                {{ requisitoCompletoDelCaso.nombre }}
                <span
                  v-if="requisitoCompletoDelCaso.descripcion || requisitoCompletoDelCaso.alarmas.length > 0"
                  class="side-related-description"
                >
                  {{ requisitoCompletoDelCaso.descripcion || 'Sin descripción' }}
                  <IconoAlarmaElemento :alarmas="requisitoCompletoDelCaso.alarmas" />
                </span>
              </p>
              <p v-else-if="casoSel.requisito" class="side-item">
                <strong>{{ casoSel.requisito.codigo }}</strong> {{ casoSel.requisito.nombre }}
              </p>
              <p v-else class="side-none">Sin requisito de software asignado</p>
            </div>

            <div v-if="requisitoCompletoDelCaso" class="side-block">
              <span class="side-label">Módulo del requisito</span>
              <p v-if="requisitoCompletoDelCaso.modulo" class="side-item">
                <strong>{{ requisitoCompletoDelCaso.modulo.codigo }}</strong>
                {{ requisitoCompletoDelCaso.modulo.nombre }}
              </p>
              <p v-else class="side-none">El requisito de software no tiene módulo</p>
            </div>

            <button v-if="puedeEditarTipo('casos-prueba')" type="button" class="btn-secondary" @click="abrirEditar(casoSel)">
              Editar caso de prueba
            </button>
          </template>

          <!-- Hito seleccionado -->
          <template v-else-if="hitoSel">
            <div class="side-header">
              <span class="code-chip">{{ hitoSel.codigo }}</span>
              <h3>Hito del proyecto</h3>
            </div>
            <p class="side-text">{{ hitoSel.nombre }}</p>
            <p v-if="hitoSel.descripcion" class="side-detail">{{ hitoSel.descripcion }}</p>
            <div class="side-block">
              <span class="side-label">Periodo</span>
              <p class="side-item">{{ hitoSel.fechaInicio }} – {{ hitoSel.fechaFin }}</p>
              <span :class="['pill', clasePill(hitoSel.estado.toUpperCase())]">
                {{ etiqueta(hitoSel.estado.toUpperCase()) }}
              </span>
            </div>
            <div class="side-block">
              <span v-if="requisitosDelHito.length" class="side-label">
                Requisitos de software asociados
              </span>
              <p v-for="r in requisitosDelHito" :key="r.id" class="side-item">
                <strong>{{ r.codigo }}</strong> {{ r.nombre }}
              </p>
              <span v-if="requisitosUsuarioDelHito.length" class="side-label">
                Requisitos de usuario asociados
              </span>
              <p v-for="r in requisitosUsuarioDelHito" :key="r.id" class="side-item">
                <strong>{{ r.codigo }}</strong> {{ r.nombre }}
              </p>
              <p v-if="!requisitosDelHito.length && !requisitosUsuarioDelHito.length" class="side-none">
                Sin requisitos asociados al hito
              </p>
            </div>
            <button v-if="puedeEditarTipo('hitos')" type="button" class="btn-secondary" @click="abrirEditar(hitoSel)">
              Editar hito
            </button>
          </template>

          <!-- Tipo de usuario seleccionado -->
          <template v-else-if="tipoUsuarioSel">
            <div class="side-header">
              <span class="code-chip">{{ tipoUsuarioSel.codigo }}</span>
              <h3>Tipo de usuario</h3>
            </div>
            <p class="side-text">{{ tipoUsuarioSel.nombre }}</p>
            <p v-if="tipoUsuarioSel.descripcion" class="side-detail">{{ tipoUsuarioSel.descripcion }}</p>
            <div class="side-block">
              <span class="side-label">Cantidad</span>
              <p class="side-item">{{ tipoUsuarioSel.cantidad }}</p>
            </div>
            <div class="side-block">
              <span class="side-label">Muestra de usuarios</span>
              <p v-if="tipoUsuarioSel.muestraUsuarios" class="side-item">{{ tipoUsuarioSel.muestraUsuarios }}</p>
              <p v-else class="side-none">Sin muestra definida</p>
            </div>
            <div class="side-block">
              <span class="side-label">Requisitos de usuario asociados</span>
              <p v-for="r in requisitosUsuarioDelTipo" :key="r.id" class="side-item">
                <strong>{{ r.codigo }}</strong> {{ r.nombre }}
              </p>
              <p v-if="!requisitosUsuarioDelTipo.length" class="side-none">
                Sin requisitos de usuario asociados
              </p>
            </div>
            <button v-if="puedeEditarTipo('tipos-usuario')" type="button" class="btn-secondary" @click="abrirEditar(tipoUsuarioSel)">
              Editar tipo de usuario
            </button>
          </template>
        </aside>
      </div>
    </main>

    <div v-if="mostrarModal" class="modal-backdrop" @click.self="mostrarModal = false">
      <div class="modal-card">
        <h3 class="modal-title">{{ tituloModal }}</h3>
        <form class="form" @submit.prevent="guardarElemento">
          <div v-if="campoEditable('nombre')" class="field-group">
            <label for="el-nombre">Nombre</label>
            <input id="el-nombre" v-model="form.nombre" type="text" maxlength="150" required />
          </div>
          <div v-if="campoEditable('descripcion')" class="field-group">
            <label for="el-desc">Descripción</label>
            <textarea id="el-desc" v-model="form.descripcion" rows="3" />
          </div>

          <template v-if="pestana === 'requisitos'">
            <div class="field-row">
              <div v-if="campoEditable('tipo')" class="field-group">
                <label for="el-tipo">Tipo de requisito de software</label>
                <select id="el-tipo" v-model="form.tipo">
                  <option value="FUNCIONAL">Funcional</option>
                  <option value="NO_FUNCIONAL">No funcional</option>
                </select>
              </div>
              <div v-if="campoEditable('prioridad')" class="field-group">
                <label for="el-prioridad">Prioridad</label>
                <select id="el-prioridad" v-model="form.prioridad">
                  <option value="ALTA">Alta</option>
                  <option value="MEDIA">Media</option>
                  <option value="BAJA">Baja</option>
                </select>
              </div>
            </div>
            <div class="field-row">
              <div v-if="campoEditable('estado')" class="field-group">
                <label for="el-estado">Estado</label>
                <select id="el-estado" v-model="form.estado">
                  <option value="BORRADOR">Borrador</option>
                  <option value="EN_REVISION">En revisión</option>
                  <option value="APROBADO">Aprobado</option>
                  <option value="EN_PROGRESO">En progreso</option>
                  <option value="COMPLETADO">Completado</option>
                </select>
              </div>
              <div v-if="campoEditable('idModulo')" class="field-group">
                <label for="el-modulo">Módulo asociado</label>
                <select id="el-modulo" v-model="form.idModulo">
                  <option value="">Sin módulo</option>
                  <option v-for="m in modulos" :key="m.id" :value="m.id">
                    {{ m.codigo }} · {{ m.nombre }}
                  </option>
                </select>
              </div>
            </div>
            <div v-if="campoEditable('idHito')" class="field-group">
              <label for="el-hito">Hito asociado</label>
              <select id="el-hito" v-model="form.idHito">
                <option value="">Sin hito</option>
                <option v-for="h in hitos" :key="h.id" :value="h.id">
                  {{ h.codigo }} · {{ h.nombre }}
                </option>
              </select>
            </div>
          </template>

          <template v-if="pestana === 'requisitos-usuario'">
            <div class="field-row">
              <div class="field-group">
                <label for="el-req-usuario-tipo">Tipo de requisito de usuario</label>
                <select id="el-req-usuario-tipo" v-model="form.tipo">
                  <option value="FUNCIONAL">Funcional</option>
                  <option value="NO_FUNCIONAL">No funcional</option>
                </select>
              </div>
              <div class="field-group">
                <label for="el-req-usuario-prioridad">Prioridad</label>
                <select id="el-req-usuario-prioridad" v-model="form.prioridad">
                  <option value="ALTA">Alta</option>
                  <option value="MEDIA">Media</option>
                  <option value="BAJA">Baja</option>
                </select>
              </div>
            </div>
            <div class="field-row">
              <div class="field-group">
                <label for="el-req-usuario-estado">Estado</label>
                <select id="el-req-usuario-estado" v-model="form.estado">
                  <option value="BORRADOR">Borrador</option>
                  <option value="EN_REVISION">En revisión</option>
                  <option value="APROBADO">Aprobado</option>
                </select>
              </div>
              <div class="field-group">
                <label for="el-req-usuario-fuente">Fuente</label>
                <input id="el-req-usuario-fuente" v-model="form.fuente" type="text" maxlength="100" />
              </div>
            </div>
            <div class="field-row">
              <div class="field-group">
                <label for="el-req-usuario-costo">Costo</label>
                <input id="el-req-usuario-costo" v-model.number="form.costo" type="number" min="0" step="1" />
              </div>
              <div class="field-group">
                <label for="el-req-usuario-estabilidad">Estabilidad</label>
                <input id="el-req-usuario-estabilidad" v-model="form.estabilidad" type="text" maxlength="50" />
              </div>
            </div>
            <div class="field-group">
              <label for="el-req-usuario-hito">Hito asociado</label>
              <select id="el-req-usuario-hito" v-model="form.idHito">
                <option value="">Sin hito</option>
                <option v-for="h in hitos" :key="h.id" :value="h.id">
                  {{ h.codigo }} · {{ h.nombre }}
                </option>
              </select>
            </div>
            <div class="field-group">
              <label for="el-req-usuario-tipos">Tipos de usuario asociados</label>
              <select id="el-req-usuario-tipos" v-model="form.idTiposUsuario" multiple size="4">
                <option v-for="tipo in tiposUsuario" :key="tipo.id" :value="tipo.id">
                  {{ tipo.codigo }} · {{ tipo.nombre }}
                </option>
              </select>
            </div>
          </template>

          <template v-if="pestana === 'casos-prueba'">
            <div class="field-group">
              <label for="el-resultado">Resultado esperado</label>
              <textarea id="el-resultado" v-model="form.resultadoEsperado" rows="2" />
            </div>
            <div class="field-row">
              <div class="field-group">
                <label for="el-resultado-aceptable">Resultado aceptable</label>
                <input id="el-resultado-aceptable" v-model="form.resultadoAceptable" type="text" />
              </div>
              <div class="field-group">
                <label for="el-resultado-optimo">Resultado óptimo</label>
                <input id="el-resultado-optimo" v-model="form.resultadoOptimo" type="text" />
              </div>
            </div>
            <div class="field-row">
              <div class="field-group">
                <label for="el-estado-caso">Estado</label>
                <select id="el-estado-caso" v-model="form.estadoCaso">
                  <option value="PENDIENTE">Pendiente</option>
                  <option value="EXITOSO">Exitoso</option>
                  <option value="FALLIDO">Fallido</option>
                </select>
              </div>
              <div class="field-group">
                <label for="el-requisito">Requisito de software asociado</label>
                <select id="el-requisito" v-model="form.idRequisito">
                  <option value="">Sin requisito de software</option>
                  <option v-for="r in requisitos" :key="r.id" :value="r.id">
                    {{ r.codigo }} · {{ r.nombre }}
                  </option>
                </select>
              </div>
            </div>
            <div class="field-group">
              <label for="el-tipos-usuario-caso">Tipos de usuario asociados</label>
              <select id="el-tipos-usuario-caso" v-model="form.idTiposUsuarioCaso" multiple size="4">
                <option v-for="tipo in tiposUsuario" :key="tipo.id" :value="tipo.id">
                  {{ tipo.codigo }} · {{ tipo.nombre }}
                </option>
              </select>
            </div>
          </template>

          <template v-if="pestana === 'hitos'">
            <div class="field-row">
              <div class="field-group">
                <label for="el-hito-inicio">Fecha de inicio</label>
                <input id="el-hito-inicio" v-model="form.fechaInicio" type="date" required />
              </div>
              <div class="field-group">
                <label for="el-hito-fin">Fecha de fin</label>
                <input id="el-hito-fin" v-model="form.fechaFin" type="date" required />
              </div>
            </div>
            <div class="field-group">
              <label for="el-hito-estado">Estado</label>
              <input id="el-hito-estado" v-model="form.estadoHito" type="text" maxlength="50" required />
            </div>
          </template>

          <template v-if="pestana === 'tipos-usuario'">
            <div class="field-group">
              <label for="el-tipo-usuario-cantidad">Cantidad</label>
              <input id="el-tipo-usuario-cantidad" v-model.number="form.cantidadTipoUsuario" type="number" min="0" step="1" required />
            </div>
            <div class="field-group">
              <label for="el-tipo-usuario-muestra">Muestra de usuarios</label>
              <textarea id="el-tipo-usuario-muestra" v-model="form.muestraUsuarios" rows="3" />
            </div>
          </template>

          <p v-if="mensajeError" class="form-error" role="alert">{{ mensajeError }}</p>

          <div class="form-buttons">
            <button type="button" class="btn-discard" @click="mostrarModal = false">Cancelar</button>
            <button type="submit" class="btn-submit" :disabled="guardando">
              {{ guardando ? 'Guardando...' : 'Guardar' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<style scoped>
.elementos-state {
  display: flex;
  flex: 1;
  width: 100%;
  background: #f8fafc;
}

.elementos-state > .loading-container {
  flex: 1;
  min-height: calc(100vh - 64px - 48px);
}

.elementos-error {
  align-items: center;
  justify-content: center;
  flex-direction: column;
  gap: 12px;
  padding: 32px;
  color: #b91c1c;
  font-size: 0.9rem;
  text-align: center;
}

.error-actions {
  display: flex;
  gap: 12px;
  align-items: center;
}

.error-actions button {
  border: 1px solid #f87171;
  border-radius: 6px;
  background: #fff;
  color: #b91c1c;
  cursor: pointer;
  padding: 8px 14px;
  font-weight: 600;
}

.error-actions a {
  color: #0d9488;
  font-weight: 600;
}

.workspace-wrapper {
  display: flex;
  min-height: calc(100vh - 64px - 48px);
  background-color: #f8fafc;
  width: 100%;
}

.workspace-main {
  flex: 1;
  min-width: 0;
  padding: 28px 34px;
  display: flex;
  flex-direction: column;
  gap: 18px;
  max-width: 1440px;
}

.message {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 16px;
  border-radius: 8px;
  font-size: 0.85rem;
  font-weight: 600;
}

.message button {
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
  background: #f0fdfa;
  border: 1px solid #99f6e4;
  color: #115e59;
}

.breadcrumb {
  display: flex;
  gap: 8px;
  align-items: center;
  font-size: 0.78rem;
  color: #64748b;
}

.breadcrumb a {
  color: #0d9488;
  text-decoration: none;
  font-weight: 600;
}

.breadcrumb a:hover {
  text-decoration: underline;
}

.page-title {
  margin: 0;
  font-size: 1.45rem;
  font-weight: 800;
  color: #0f172a;
}

.page-subtitle {
  margin: 4px 0 0;
  font-size: 0.85rem;
  color: #64748b;
}

.tabs {
  display: flex;
  gap: 6px;
  border-bottom: 1px solid #e2e8f0;
}

.tab {
  border: 0;
  background: transparent;
  padding: 10px 16px;
  font-size: 0.85rem;
  font-weight: 600;
  color: #64748b;
  cursor: pointer;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
}

.tab:hover {
  color: #0f172a;
}

.tab.active {
  color: #008779;
  border-bottom-color: #008779;
}

.tab-count {
  margin-left: 6px;
  padding: 1px 8px;
  border-radius: 999px;
  background: #f1f5f9;
  color: #475569;
  font-size: 0.72rem;
}

.content-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: 20px;
  align-items: start;
}

.table-card,
.side-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 18px;
}

.toolbar {
  display: flex;
  gap: 10px;
  align-items: center;
  margin-bottom: 14px;
  flex-wrap: wrap;
}

.search-input,
.filter-select {
  padding: 9px 12px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  font-size: 0.82rem;
  color: #1e293b;
  background: #ffffff;
  outline: none;
}

.search-input {
  flex: 1;
  min-width: 160px;
}

.search-input:focus,
.filter-select:focus {
  border-color: #0d9488;
}

.btn-primary {
  background: #008779;
  color: #ffffff;
  border: 0;
  padding: 9px 14px;
  border-radius: 8px;
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
}

.btn-primary:hover {
  background: #006f63;
}

.table-wrap {
  overflow-x: auto;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.82rem;
}

.data-table th {
  text-align: left;
  padding: 10px 12px;
  font-size: 0.7rem;
  font-weight: 700;
  color: #64748b;
  background: #f8fafc;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.data-table td {
  padding: 12px;
  border-top: 1px solid #f1f5f9;
  vertical-align: middle;
}

.data-table tbody tr {
  cursor: pointer;
}

.data-table tbody tr:hover {
  background: #f8fafc;
}

.data-table tbody tr.selected {
  background: #ccfbf1;
}

.text-right {
  text-align: right !important;
}

.col-code {
  font-weight: 700;
  color: #0f172a;
  white-space: nowrap;
}

.col-title {
  font-weight: 600;
  color: #1e293b;
}

.col-sub {
  font-size: 0.72rem;
  color: #94a3b8;
}

.col-muted {
  color: #64748b;
}

.element-description-alert {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.side-related-description {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: #64748b;
  font-size: 0.75rem;
}

.col-actions {
  text-align: right;
  white-space: nowrap;
}

.pill {
  display: inline-block;
  padding: 3px 9px;
  border-radius: 999px;
  font-size: 0.68rem;
  font-weight: 700;
  white-space: nowrap;
}

.pill-red {
  background: #fee2e2;
  color: #b91c1c;
}

.pill-yellow {
  background: #fef9c3;
  color: #a16207;
}

.pill-green {
  background: #dcfce7;
  color: #15803d;
}

.pill-gray {
  background: #f1f5f9;
  color: #475569;
}

.empty-box {
  margin: 0;
  padding: 28px 12px;
  text-align: center;
  font-size: 0.85rem;
  color: #64748b;
  background: #f8fafc;
  border-radius: 8px;
}

.side-card {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.side-empty {
  margin: 0;
  font-size: 0.82rem;
  color: #64748b;
  text-align: center;
  padding: 18px 4px;
}

.side-header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.side-header h3 {
  margin: 0;
  font-size: 0.92rem;
  font-weight: 700;
  color: #0f172a;
}

.code-chip {
  background: #dbeafe;
  color: #1d4ed8;
  font-size: 0.68rem;
  font-weight: 700;
  padding: 3px 8px;
  border-radius: 6px;
}

.side-text {
  margin: 0;
  font-size: 0.85rem;
  font-weight: 600;
  color: #1e293b;
}

.side-detail {
  margin: 0;
  font-size: 0.78rem;
  color: #64748b;
}

.side-block {
  background: #f8fafc;
  border-radius: 8px;
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.side-label {
  font-size: 0.66rem;
  font-weight: 700;
  color: #0d9488;
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.side-item {
  margin: 0;
  font-size: 0.8rem;
  color: #334155;
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  align-items: center;
}

.side-none {
  margin: 0;
  font-size: 0.78rem;
  color: #94a3b8;
}

.btn-secondary {
  background: #ccfbf1;
  color: #0f766e;
  border: 0;
  padding: 10px;
  border-radius: 8px;
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
}

.btn-secondary:hover {
  background: #99f6e4;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 60;
  padding: 16px;
}

.modal-card {
  background: #ffffff;
  border-radius: 12px;
  padding: 24px;
  width: 100%;
  max-width: 520px;
  max-height: 90vh;
  overflow-y: auto;
  border: 1px solid #e2e8f0;
}

.modal-title {
  margin: 0 0 16px;
  font-size: 1.05rem;
  font-weight: 700;
  color: #0f172a;
}

.form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.field-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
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
.field-group select,
.field-group textarea {
  padding: 9px 12px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  font-size: 0.82rem;
  font-family: inherit;
  color: #1e293b;
  background: #ffffff;
  outline: none;
  resize: vertical;
}

.field-group input:focus,
.field-group select:focus,
.field-group textarea:focus {
  border-color: #0d9488;
}

.form-error {
  margin: 0;
  font-size: 0.8rem;
  font-weight: 600;
  color: #b91c1c;
}

.form-buttons {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  margin-top: 4px;
}

.btn-discard {
  background: #f8fafc;
  color: #475569;
  border: 1px solid #e2e8f0;
  padding: 10px;
  border-radius: 8px;
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
}

.btn-discard:hover {
  background: #f1f5f9;
}

.btn-submit {
  background: #008779;
  color: #ffffff;
  border: 0;
  padding: 10px;
  border-radius: 8px;
  font-size: 0.82rem;
  font-weight: 600;
  cursor: pointer;
}

.btn-submit:hover {
  background: #006f63;
}

.btn-submit:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

@media (max-width: 1080px) {
  .content-grid {
    grid-template-columns: 1fr;
  }
}
</style>
