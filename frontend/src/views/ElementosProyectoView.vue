<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import AppSidebar from '@/components/AppSidebar.vue'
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
  type ModuloItem,
  type PrioridadRequisito,
  type RequisitoItem,
  type TipoElemento,
  type TipoRequisito,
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
const requisitos = ref<RequisitoItem[]>([])
const modulos = ref<ModuloItem[]>([])
const casosPrueba = ref<CasoPruebaItem[]>([])

const pestana = ref<TipoElemento>('requisitos')
const busqueda = ref('')
const filtroPrioridad = ref<'TODAS' | PrioridadRequisito>('TODAS')
const seleccionadoId = ref<string | null>(null)

const pestanas: { tipo: TipoElemento; titulo: string }[] = [
  { tipo: 'requisitos', titulo: 'Requisitos' },
  { tipo: 'modulos', titulo: 'Módulos' },
  { tipo: 'casos-prueba', titulo: 'Casos de Prueba' },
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
  PENDIENTE: 'Pendiente',
  EXITOSO: 'Exitoso',
  FALLIDO: 'Fallido',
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
      return 'pill-green'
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
const casosFiltrados = computed(() =>
  casosPrueba.value.filter((c) => coincide(c.codigo, c.nombre, c.descripcion, c.requisito?.nombre)),
)

const cantidades = computed<Record<TipoElemento, number>>(() => ({
  requisitos: requisitos.value.length,
  modulos: modulos.value.length,
  'casos-prueba': casosPrueba.value.length,
}))

const nombreElemento: Record<TipoElemento, string> = {
  requisitos: 'Requisito',
  modulos: 'Módulo',
  'casos-prueba': 'Caso de prueba',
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
const requisitoCompletoDelCaso = computed(() =>
  casoSel.value?.requisito
    ? (requisitos.value.find((r) => r.id === casoSel.value?.requisito?.id) ?? null)
    : null,
)
const hayPanel = computed(() => !!(requisitoSel.value || moduloSel.value || casoSel.value))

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
    requisitos.value = datos.requisitos
    modulos.value = datos.modulos
    casosPrueba.value = datos.casosPrueba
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
    requisitos.value = datos.requisitos
    modulos.value = datos.modulos
    casosPrueba.value = datos.casosPrueba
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
  resultadoEsperado: '',
  estadoCaso: 'PENDIENTE' as EstadoCasoPrueba,
  idRequisito: '',
})

function reiniciarFormulario(): void {
  form.nombre = ''
  form.descripcion = ''
  form.tipo = 'FUNCIONAL'
  form.prioridad = 'MEDIA'
  form.estado = 'BORRADOR'
  form.idModulo = ''
  form.resultadoEsperado = ''
  form.estadoCaso = 'PENDIENTE'
  form.idRequisito = ''
}

function abrirCrear(): void {
  reiniciarFormulario()
  editandoId.value = null
  mensajeError.value = ''
  mostrarModal.value = true
}

function abrirEditar(item: RequisitoItem | ModuloItem | CasoPruebaItem): void {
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
  } else if (pestana.value === 'casos-prueba') {
    const c = item as CasoPruebaItem
    form.resultadoEsperado = c.resultadoEsperado ?? ''
    form.estadoCaso = c.estado
    form.idRequisito = c.requisito?.id ?? ''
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
    }
  }
  if (pestana.value === 'casos-prueba') {
    return {
      ...base,
      resultadoEsperado: form.resultadoEsperado.trim() || null,
      estado: form.estadoCaso,
      idRequisito: form.idRequisito || null,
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
    if (editandoId.value) {
      await actualizarElementoApi(idProyecto.value, tipo, editandoId.value, construirPayload())
      mensajeExito.value = `${nombreElemento[tipo]} actualizado correctamente.`
    } else {
      await crearElementoApi(idProyecto.value, tipo, construirPayload())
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

async function eliminarElemento(item: RequisitoItem | ModuloItem | CasoPruebaItem): Promise<void> {
  const tipo = pestana.value
  const aviso =
    tipo === 'modulos'
      ? 'Sus requisitos quedarán sin módulo.'
      : tipo === 'requisitos'
        ? 'Sus casos de prueba quedarán sin requisito.'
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
      <RouterLink to="/dashboard">Volver al dashboard</RouterLink>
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
        <RouterLink to="/dashboard">Proyectos</RouterLink>
        <span>›</span>
        <span>{{ nombreProyecto }}</span>
        <span>›</span>
        <strong>Elementos</strong>
      </nav>

      <header>
        <h1 class="page-title">Elementos del Proyecto: {{ nombreProyecto }}</h1>
        <p class="page-subtitle">
          Especifique los requisitos, configure módulos y registre los casos de prueba.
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
            <button v-if="puedeEditar" type="button" class="btn-primary" @click="abrirCrear">
              + Nuevo {{ nombreElemento[pestana].toLowerCase() }}
            </button>
          </div>

          <!-- Requisitos -->
          <template v-if="pestana === 'requisitos'">
            <p v-if="requisitosFiltrados.length === 0" class="empty-box">
              {{ requisitos.length === 0 ? 'Aún no hay requisitos en este proyecto.' : 'Ningún requisito coincide con el filtro.' }}
            </p>
            <div v-else class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Requisito</th>
                    <th>Prioridad</th>
                    <th>Módulo asociado</th>
                    <th>Estado</th>
                    <th v-if="puedeEditar" class="text-right">Acciones</th>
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
                    </td>
                    <td><span :class="['pill', clasePill(r.prioridad)]">{{ etiqueta(r.prioridad) }}</span></td>
                    <td class="col-muted">{{ r.modulo ? r.modulo.nombre : 'Sin módulo' }}</td>
                    <td><span :class="['pill', clasePill(r.estado)]">{{ etiqueta(r.estado) }}</span></td>
                    <td v-if="puedeEditar" class="col-actions" @click.stop>
                      <button type="button" class="link-btn" @click="abrirEditar(r)">Editar</button>
                      <button type="button" class="link-btn danger" @click="eliminarElemento(r)">Eliminar</button>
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
                    <th>Requisitos</th>
                    <th v-if="puedeEditar" class="text-right">Acciones</th>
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
                    <td v-if="puedeEditar" class="col-actions" @click.stop>
                      <button type="button" class="link-btn" @click="abrirEditar(m)">Editar</button>
                      <button type="button" class="link-btn danger" @click="eliminarElemento(m)">Eliminar</button>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>

          <!-- Casos de prueba -->
          <template v-else>
            <p v-if="casosFiltrados.length === 0" class="empty-box">
              {{ casosPrueba.length === 0 ? 'Aún no hay casos de prueba en este proyecto.' : 'Ningún caso de prueba coincide con el filtro.' }}
            </p>
            <div v-else class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Caso de prueba</th>
                    <th>Requisito asociado</th>
                    <th>Estado</th>
                    <th v-if="puedeEditar" class="text-right">Acciones</th>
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
                    <td><span :class="['pill', clasePill(c.estado)]">{{ etiqueta(c.estado) }}</span></td>
                    <td v-if="puedeEditar" class="col-actions" @click.stop>
                      <button type="button" class="link-btn" @click="abrirEditar(c)">Editar</button>
                      <button type="button" class="link-btn danger" @click="eliminarElemento(c)">Eliminar</button>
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
              <h3>Asociación del Elemento</h3>
            </div>
            <p class="side-text">{{ requisitoSel.nombre }}</p>
            <p v-if="requisitoSel.descripcion" class="side-detail">{{ requisitoSel.descripcion }}</p>

            <div class="side-block">
              <span class="side-label">Módulo vinculado</span>
              <p v-if="requisitoSel.modulo" class="side-item">
                <strong>{{ requisitoSel.modulo.codigo }}</strong> {{ requisitoSel.modulo.nombre }}
              </p>
              <p v-else class="side-none">Sin módulo asignado</p>
            </div>

            <div class="side-block">
              <span class="side-label">Casos de prueba</span>
              <p v-for="c in casosDelRequisito" :key="c.id" class="side-item">
                <strong>{{ c.codigo }}</strong> {{ c.nombre }}
                <span :class="['pill', clasePill(c.estado)]">{{ etiqueta(c.estado) }}</span>
              </p>
              <p v-if="casosDelRequisito.length === 0" class="side-none">Sin casos de prueba</p>
            </div>

            <button v-if="puedeEditar" type="button" class="btn-secondary" @click="abrirEditar(requisitoSel)">
              Editar asociaciones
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
              <span class="side-label">Requisitos del módulo</span>
              <p v-for="r in requisitosDelModulo" :key="r.id" class="side-item">
                <strong>{{ r.codigo }}</strong> {{ r.nombre }}
              </p>
              <p v-if="requisitosDelModulo.length === 0" class="side-none">Sin requisitos asociados</p>
            </div>

            <button v-if="puedeEditar" type="button" class="btn-secondary" @click="abrirEditar(moduloSel)">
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
              <span class="side-label">Requisito vinculado</span>
              <p v-if="casoSel.requisito" class="side-item">
                <strong>{{ casoSel.requisito.codigo }}</strong> {{ casoSel.requisito.nombre }}
              </p>
              <p v-else class="side-none">Sin requisito asignado</p>
            </div>

            <div v-if="requisitoCompletoDelCaso" class="side-block">
              <span class="side-label">Módulo del requisito</span>
              <p v-if="requisitoCompletoDelCaso.modulo" class="side-item">
                <strong>{{ requisitoCompletoDelCaso.modulo.codigo }}</strong>
                {{ requisitoCompletoDelCaso.modulo.nombre }}
              </p>
              <p v-else class="side-none">El requisito no tiene módulo</p>
            </div>

            <button v-if="puedeEditar" type="button" class="btn-secondary" @click="abrirEditar(casoSel)">
              Editar caso de prueba
            </button>
          </template>
        </aside>
      </div>
    </main>

    <div v-if="mostrarModal" class="modal-backdrop" @click.self="mostrarModal = false">
      <div class="modal-card">
        <h3 class="modal-title">{{ tituloModal }}</h3>
        <form class="form" @submit.prevent="guardarElemento">
          <div class="field-group">
            <label for="el-nombre">Nombre</label>
            <input id="el-nombre" v-model="form.nombre" type="text" maxlength="200" required />
          </div>
          <div class="field-group">
            <label for="el-desc">Descripción</label>
            <textarea id="el-desc" v-model="form.descripcion" rows="3" />
          </div>

          <template v-if="pestana === 'requisitos'">
            <div class="field-row">
              <div class="field-group">
                <label for="el-tipo">Tipo</label>
                <select id="el-tipo" v-model="form.tipo">
                  <option value="FUNCIONAL">Funcional</option>
                  <option value="NO_FUNCIONAL">No funcional</option>
                </select>
              </div>
              <div class="field-group">
                <label for="el-prioridad">Prioridad</label>
                <select id="el-prioridad" v-model="form.prioridad">
                  <option value="ALTA">Alta</option>
                  <option value="MEDIA">Media</option>
                  <option value="BAJA">Baja</option>
                </select>
              </div>
            </div>
            <div class="field-row">
              <div class="field-group">
                <label for="el-estado">Estado</label>
                <select id="el-estado" v-model="form.estado">
                  <option value="BORRADOR">Borrador</option>
                  <option value="EN_REVISION">En revisión</option>
                  <option value="APROBADO">Aprobado</option>
                </select>
              </div>
              <div class="field-group">
                <label for="el-modulo">Módulo asociado</label>
                <select id="el-modulo" v-model="form.idModulo">
                  <option value="">Sin módulo</option>
                  <option v-for="m in modulos" :key="m.id" :value="m.id">
                    {{ m.codigo }} · {{ m.nombre }}
                  </option>
                </select>
              </div>
            </div>
          </template>

          <template v-if="pestana === 'casos-prueba'">
            <div class="field-group">
              <label for="el-resultado">Resultado esperado</label>
              <textarea id="el-resultado" v-model="form.resultadoEsperado" rows="2" />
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
                <label for="el-requisito">Requisito asociado</label>
                <select id="el-requisito" v-model="form.idRequisito">
                  <option value="">Sin requisito</option>
                  <option v-for="r in requisitos" :key="r.id" :value="r.id">
                    {{ r.codigo }} · {{ r.nombre }}
                  </option>
                </select>
              </div>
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

.col-actions {
  text-align: right;
  white-space: nowrap;
}

.link-btn {
  border: 0;
  background: transparent;
  color: #0d9488;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  padding: 4px 6px;
}

.link-btn:hover {
  text-decoration: underline;
}

.link-btn.danger {
  color: #dc2626;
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
