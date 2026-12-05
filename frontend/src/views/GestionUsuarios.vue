<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import AppSidebar from '@/components/AppSidebar.vue'
import LoadingSpinner from '@/components/LoadingSpinner.vue'

interface UsuarioItem {
  id: string
  nombre: string
  correo: string
  esAdministrador: boolean
}

interface CursoItem {
  id: string
  nombre: string
  semestre: string
}

const usuarios = ref<UsuarioItem[]>([])
const cursos = ref<CursoItem[]>([])
const cargando = ref(true)
const guardando = ref(false)
const error = ref('')
const exito = ref('')
const busqueda = ref('')
const mostrarFormulario = ref(false)
const erroresFormulario = reactive({
  nombre: '',
  correo: '',
  contrasena: '',
})

const form = reactive({
  nombre: '',
  correo: '',
  contrasena: '',
  idsCursos: [] as string[],
})

const usuariosFiltrados = computed(() => {
  const texto = busqueda.value.trim().toLocaleLowerCase()
  if (!texto) return usuarios.value
  return usuarios.value.filter(
    (usuario) =>
      usuario.nombre.toLocaleLowerCase().includes(texto) ||
      usuario.correo.toLocaleLowerCase().includes(texto),
  )
})

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(url, {
      ...init,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...init?.headers,
      },
    })
  } catch {
    throw new Error('No se pudo conectar con el servidor.')
  }

  const result = await response.json().catch(() => ({}))
  if (!response.ok) {
    const body = result as { error?: string }
    throw new Error(body.error ?? 'No se pudo completar la operación.')
  }
  return result as T
}

async function cargarUsuarios(): Promise<void> {
  cargando.value = true
  error.value = ''
  try {
    const [listaUsuarios, listaCursos] = await Promise.all([
      request<UsuarioItem[]>('/api/usuarios'),
      request<CursoItem[]>('/api/usuarios/cursos'),
    ])
    usuarios.value = listaUsuarios
    cursos.value = listaCursos
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : 'No se pudieron cargar los usuarios.'
  } finally {
    cargando.value = false
  }
}

function limpiarFormulario(): void {
  form.nombre = ''
  form.correo = ''
  form.contrasena = ''
  form.idsCursos = []
  erroresFormulario.nombre = ''
  erroresFormulario.correo = ''
  erroresFormulario.contrasena = ''
}

function limpiarErroresFormulario(): void {
  erroresFormulario.nombre = ''
  erroresFormulario.correo = ''
  erroresFormulario.contrasena = ''
}

function asignarErrorFormulario(mensaje: string): void {
  const mensajeNormalizado = mensaje.toLocaleLowerCase()
  if (mensajeNormalizado.includes('correo')) {
    erroresFormulario.correo = mensaje
    return
  }
  if (mensajeNormalizado.includes('contraseña') || mensajeNormalizado.includes('contrasena')) {
    erroresFormulario.contrasena = mensaje
    return
  }
  if (mensajeNormalizado.includes('nombre')) {
    erroresFormulario.nombre = mensaje
    return
  }
  error.value = mensaje
}

async function crearUsuario(): Promise<void> {
  error.value = ''
  exito.value = ''
  limpiarErroresFormulario()
  if (!form.nombre.trim() || !form.correo.trim() || !form.contrasena) {
    if (!form.nombre.trim()) erroresFormulario.nombre = 'El nombre es obligatorio'
    if (!form.correo.trim()) erroresFormulario.correo = 'El correo es obligatorio'
    if (!form.contrasena) erroresFormulario.contrasena = 'La contraseña es obligatoria'
    return
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.correo.trim())) {
    erroresFormulario.correo = 'El correo no es válido'
    return
  }
  if (form.contrasena.length < 8) {
    erroresFormulario.contrasena = 'La contraseña debe tener al menos 8 caracteres'
    return
  }

  guardando.value = true
  try {
    await request<UsuarioItem>('/api/usuarios', {
      method: 'POST',
      body: JSON.stringify({
        nombre: form.nombre.trim(),
        correo: form.correo.trim(),
        contrasena: form.contrasena,
        idsCursos: form.idsCursos,
      }),
    })
    exito.value = 'El usuario fue creado correctamente.'
    mostrarFormulario.value = false
    limpiarFormulario()
    await cargarUsuarios()
  } catch (reason) {
    const mensaje = reason instanceof Error ? reason.message : 'No se pudo crear el usuario.'
    asignarErrorFormulario(mensaje)
  } finally {
    guardando.value = false
  }
}

onMounted(() => {
  void cargarUsuarios()
})
</script>

<template>
  <LoadingSpinner v-if="cargando" mensaje="Cargando usuarios..." />
  <div v-else class="users-layout">
    <AppSidebar :es-administrador="true" />
    <main class="users-main">
      <div v-if="error" class="message error-message" role="alert">
        <span>{{ error }}</span>
        <button type="button" aria-label="Cerrar mensaje" @click="error = ''">×</button>
      </div>
      <div v-if="exito" class="message success-message" role="status">
        <span>{{ exito }}</span>
        <button type="button" aria-label="Cerrar mensaje" @click="exito = ''">×</button>
      </div>

      <header class="page-header">
        <div>
          <p class="eyebrow">VibeDocs / Administración</p>
          <h1>Gestión de usuarios</h1>
          <p class="subtitle">Administra las cuentas registradas en la plataforma.</p>
        </div>
        <button type="button" class="primary-button" @click="mostrarFormulario = !mostrarFormulario">
          Nuevo usuario
        </button>
      </header>

      <section class="card">
        <div class="table-toolbar">
          <h2>Usuarios registrados</h2>
          <input v-model="busqueda" type="search" placeholder="Buscar por nombre o correo">
        </div>

        <p v-if="usuariosFiltrados.length === 0" class="empty-state">
          {{ usuarios.length === 0 ? 'No existen usuarios registrados.' : 'No hay coincidencias.' }}
        </p>
        <div v-else class="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Correo</th>
                <th>Rol</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="usuario in usuariosFiltrados" :key="usuario.id">
                <td>{{ usuario.nombre }}</td>
                <td>{{ usuario.correo }}</td>
                <td>
                  <span :class="['role-badge', { admin: usuario.esAdministrador }]">
                    {{ usuario.esAdministrador ? 'Administrador' : 'Usuario' }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </main>

    <div v-if="mostrarFormulario" class="modal-backdrop" @click.self="mostrarFormulario = false">
      <section class="modal-card" role="dialog" aria-modal="true" aria-labelledby="create-user-title">
        <div class="modal-header">
          <h2 id="create-user-title">Crear usuario</h2>
          <button type="button" class="close-button" aria-label="Cerrar" @click="mostrarFormulario = false">
            ×
          </button>
        </div>
        <form class="user-form" novalidate @submit.prevent="crearUsuario">
          <label :class="{ 'field-with-error': erroresFormulario.nombre }">
            Nombre completo
            <input
              v-model.trim="form.nombre"
              type="text"
              required
              autocomplete="name"
              @input="erroresFormulario.nombre = ''"
            >
            <span v-if="erroresFormulario.nombre" class="field-error">
              {{ erroresFormulario.nombre }}
            </span>
          </label>
          <label :class="{ 'field-with-error': erroresFormulario.correo }">
            Correo electrónico
            <input
              v-model.trim="form.correo"
              type="email"
              required
              autocomplete="email"
              @input="erroresFormulario.correo = ''"
            >
            <span v-if="erroresFormulario.correo" class="field-error">
              {{ erroresFormulario.correo }}
            </span>
          </label>
          <label :class="{ 'field-with-error': erroresFormulario.contrasena }">
            Contraseña
            <input
              v-model="form.contrasena"
              type="password"
              minlength="8"
              required
              autocomplete="new-password"
              @input="erroresFormulario.contrasena = ''"
            >
            <span v-if="erroresFormulario.contrasena" class="field-error">
              {{ erroresFormulario.contrasena }}
            </span>
          </label>
          <fieldset class="course-fieldset">
            <legend>Cursos a los que pertenece</legend>
            <p v-if="cursos.length === 0" class="course-empty">
              No hay cursos disponibles. Ejecuta el seed del backend para cargarlos.
            </p>
            <div v-else class="course-options">
              <label v-for="curso in cursos" :key="curso.id" class="course-checkbox">
                <input v-model="form.idsCursos" type="checkbox" :value="curso.id">
                <span>{{ curso.nombre }} <small>Semestres: {{ curso.semestre }}</small></span>
              </label>
            </div>
          </fieldset>
          <div class="modal-actions">
            <button type="button" class="secondary-button" @click="mostrarFormulario = false">
              Cancelar
            </button>
            <button class="primary-button" type="submit" :disabled="guardando">
              {{ guardando ? 'Guardando...' : 'Crear usuario' }}
            </button>
          </div>
        </form>
      </section>
    </div>
  </div>
</template>

<style scoped>
.users-layout {
  display: flex;
  flex: 1;
  min-height: calc(100vh - 64px - 48px);
  background: #f8fafc;
}

.users-main {
  flex: 1;
  min-width: 0;
  padding: 32px;
}

.page-header,
.table-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
}

.page-header {
  margin-bottom: 24px;
}

.eyebrow {
  margin: 0 0 6px;
  color: #0d9488;
  font-size: 0.75rem;
  font-weight: 700;
}

h1,
h2 {
  margin: 0;
  color: #0f172a;
}

h1 {
  font-size: 1.5rem;
}

h2 {
  font-size: 1rem;
}

.subtitle {
  margin: 6px 0 0;
  color: #64748b;
  font-size: 0.85rem;
}

.card {
  margin-bottom: 24px;
  padding: 24px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: #ffffff;
}

.primary-button {
  border: 0;
  border-radius: 7px;
  padding: 10px 16px;
  background: #008779;
  color: #ffffff;
  cursor: pointer;
  font-weight: 600;
}

.primary-button:disabled {
  cursor: wait;
  opacity: 0.65;
}

.user-form {
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
  margin-top: 18px;
}

.user-form label {
  display: flex;
  flex-direction: column;
  gap: 6px;
  color: #334155;
  font-size: 0.8rem;
  font-weight: 600;
}

.course-fieldset {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin: 0;
  padding: 14px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
}

.course-options {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  align-items: start;
  gap: 12px 16px;
}

.course-fieldset legend {
  padding: 0 6px;
  color: #334155;
  font-size: 0.8rem;
  font-weight: 700;
}

.user-form label.course-checkbox {
  flex-direction: row;
  align-items: center;
  gap: 8px;
  font-weight: 500;
}

.course-checkbox input {
  accent-color: #008779;
}

.course-checkbox small {
  color: #64748b;
  font-weight: 400;
}

.course-empty {
  margin: 0;
  color: #64748b;
  font-size: 0.78rem;
}

.user-form input {
  width: 100%;
  box-sizing: border-box;
}

.field-error {
  color: #b91c1c;
  font-size: 0.75rem;
  font-weight: 500;
}

.field-with-error input {
  border-color: #ef4444;
}

.user-form input,
.table-toolbar input {
  border: 1px solid #cbd5e1;
  border-radius: 7px;
  padding: 9px 10px;
  color: #1e293b;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 80;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgb(15 23 42 / 45%);
}

.modal-card {
  width: min(100%, 460px);
  padding: 32px;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  background: #ffffff;
  box-shadow: 0 20px 40px rgb(15 23 42 / 18%);
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
}

.close-button {
  border: 0;
  background: transparent;
  color: #64748b;
  cursor: pointer;
  font-size: 1.5rem;
  line-height: 1;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.secondary-button {
  border: 1px solid #cbd5e1;
  border-radius: 7px;
  padding: 10px 16px;
  background: #ffffff;
  color: #475569;
  cursor: pointer;
  font-weight: 600;
}

.message {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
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
  font-size: 1.1rem;
}

.error-message {
  border: 1px solid #fecaca;
  background: #fef2f2;
  color: #b91c1c;
}

.success-message {
  border: 1px solid #a7f3d0;
  background: #ecfdf5;
  color: #047857;
}

.table-toolbar {
  margin-bottom: 18px;
}

.table-toolbar input {
  width: min(280px, 100%);
}

.table-wrapper {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.85rem;
}

th,
td {
  padding: 13px 10px;
  border-bottom: 1px solid #f1f5f9;
  text-align: center;
}

th {
  color: #64748b;
  font-size: 0.75rem;
  text-transform: uppercase;
}

td {
  color: #334155;
}

.role-badge {
  display: inline-block;
  border-radius: 999px;
  padding: 4px 9px;
  background: #f1f5f9;
  color: #475569;
  font-size: 0.72rem;
  font-weight: 700;
}

.role-badge.admin {
  background: #ccfbf1;
  color: #0f766e;
}

.empty-state {
  padding: 48px 16px;
  color: #64748b;
  text-align: center;
}

@media (max-width: 800px) {
  .users-main {
    padding: 20px;
  }

  .page-header,
  .table-toolbar {
    align-items: flex-start;
    flex-direction: column;
  }

}
</style>
