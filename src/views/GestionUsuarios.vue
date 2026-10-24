<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'

type UserStatus = 'active' | 'inactive'
type Team = { id: string; name: string }
type UserTask = { id: string; title: string; createdAt: string }
type ManagedUser = {
  id: string
  username: string
  status: UserStatus
  team_id: string | null
  team_name: string | null
  tasks: UserTask[]
}
type ApiError = { error?: string }
type Action = 'team' | 'task'

const router = useRouter()
const users = ref<ManagedUser[]>([])
const teams = ref<Team[]>([])
const isLoading = ref(true)
const isSaving = ref(false)
const errorMessage = ref('')
const successMessage = ref('')
const activeUserId = ref<string | null>(null)
const activeAction = ref<Action | null>(null)
const selectedTeamId = ref('')
const newTeamName = ref('')
const taskTitle = ref('')

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  let response: Response
  try {
    const headers = new Headers(init?.headers)
    if (init?.body && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json')
    }
    response = await fetch(url, {
      ...init,
      credentials: 'same-origin',
      headers,
    })
  } catch {
    throw new Error('No se pudo conectar con el servidor.')
  }

  const result = (await response.json().catch(() => ({}))) as ApiError
  if (response.status === 401) {
    await router.replace({ name: 'login', query: { redirect: '/usuarios' } })
    throw new Error('Tu sesión terminó. Inicia sesión para continuar.')
  }
  if (!response.ok) {
    throw new Error(result.error ?? 'No se pudo completar la operación.')
  }
  return result as T
}

async function loadData() {
  isLoading.value = true
  errorMessage.value = ''
  try {
    const [userResult, teamResult] = await Promise.all([
      request<{ users: ManagedUser[] }>('/api/users'),
      request<{ teams: Team[] }>('/api/teams'),
    ])
    users.value = userResult.users
    teams.value = teamResult.teams
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'No se pudieron cargar los datos.'
  } finally {
    isLoading.value = false
  }
}

function openAction(user: ManagedUser, action: Action) {
  if (activeUserId.value === user.id && activeAction.value === action) {
    activeUserId.value = null
    activeAction.value = null
    return
  }
  activeUserId.value = user.id
  activeAction.value = action
  selectedTeamId.value = user.team_id ?? ''
  taskTitle.value = ''
  errorMessage.value = ''
  successMessage.value = ''
}

async function createTeam() {
  errorMessage.value = ''
  successMessage.value = ''
  isSaving.value = true
  try {
    const result = await request<{ team: Team }>('/api/teams', {
      method: 'POST',
      body: JSON.stringify({ name: newTeamName.value }),
    })
    teams.value = [...teams.value, result.team].sort((a, b) => a.name.localeCompare(b.name))
    selectedTeamId.value = result.team.id
    newTeamName.value = ''
    successMessage.value = `Equipo «${result.team.name}» creado. Ahora puedes asignarlo a un usuario.`
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'No se pudo crear el equipo.'
  } finally {
    isSaving.value = false
  }
}

async function assignTeam(user: ManagedUser) {
  errorMessage.value = ''
  successMessage.value = ''
  isSaving.value = true
  try {
    await request(`/api/users/${user.id}/team`, {
      method: 'PATCH',
      body: JSON.stringify({ teamId: selectedTeamId.value || null }),
    })
    activeUserId.value = null
    activeAction.value = null
    successMessage.value = `Equipo actualizado para ${user.username}.`
    await loadData()
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'No se pudo asignar el equipo.'
  } finally {
    isSaving.value = false
  }
}

async function changeStatus(user: ManagedUser) {
  errorMessage.value = ''
  successMessage.value = ''
  isSaving.value = true
  try {
    const status: UserStatus = user.status === 'active' ? 'inactive' : 'active'
    await request(`/api/users/${user.id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    })
    successMessage.value = `Estado actualizado para ${user.username}.`
    await loadData()
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'No se pudo cambiar el estado.'
  } finally {
    isSaving.value = false
  }
}

async function assignTask(user: ManagedUser) {
  errorMessage.value = ''
  successMessage.value = ''
  isSaving.value = true
  try {
    await request(`/api/users/${user.id}/tasks`, {
      method: 'POST',
      body: JSON.stringify({ title: taskTitle.value }),
    })
    activeUserId.value = null
    activeAction.value = null
    taskTitle.value = ''
    successMessage.value = `Tarea asignada a ${user.username}.`
    await loadData()
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : 'No se pudo asignar la tarea.'
  } finally {
    isSaving.value = false
  }
}

onMounted(loadData)
</script>

<template>
  <main>
    <h1>Gestión de usuarios</h1>
    <p><RouterLink to="/">Volver a la página principal</RouterLink></p>

    <section aria-labelledby="teams-heading">
      <h2 id="teams-heading">Equipos</h2>
      <form @submit.prevent="createTeam">
        <label for="new-team-name">Crear equipo</label>
        <input
          id="new-team-name"
          v-model.trim="newTeamName"
          minlength="2"
          maxlength="60"
          required
        >
        <button type="submit" :disabled="isSaving">Crear equipo</button>
      </form>
    </section>

    <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>
    <p v-if="successMessage" role="status">{{ successMessage }}</p>
    <p v-if="isLoading" role="status">Cargando usuarios…</p>

    <template v-else>
      <p v-if="users.length === 0 && !errorMessage">Todavía no hay usuarios registrados.</p>

      <table v-else-if="users.length > 0">
        <caption>Usuarios registrados y sus equipos y tareas</caption>
        <thead>
          <tr>
            <th scope="col">Usuario</th>
            <th scope="col">Estado</th>
            <th scope="col">Equipo</th>
            <th scope="col">Tareas</th>
            <th scope="col">Acciones</th>
          </tr>
        </thead>
        <tbody>
          <template v-for="user in users" :key="user.id">
            <tr>
              <th scope="row">{{ user.username }}</th>
              <td>{{ user.status === 'active' ? 'Activo' : 'Inactivo' }}</td>
              <td>{{ user.team_name ?? 'Sin equipo' }}</td>
              <td>
                <ul v-if="user.tasks.length">
                  <li v-for="task in user.tasks" :key="task.id">{{ task.title }}</li>
                </ul>
                <span v-else>Sin tareas</span>
              </td>
              <td>
                <button type="button" @click="openAction(user, 'team')">Asignar equipo</button>
                <button type="button" :disabled="isSaving" @click="changeStatus(user)">
                  {{ user.status === 'active' ? 'Desactivar' : 'Activar' }}
                </button>
                <button type="button" @click="openAction(user, 'task')">Asignar tarea</button>
              </td>
            </tr>
            <tr v-if="activeUserId === user.id && activeAction">
              <td colspan="5">
                <form v-if="activeAction === 'team'" @submit.prevent="assignTeam(user)">
                  <label :for="`team-${user.id}`">Equipo para {{ user.username }}</label>
                  <select :id="`team-${user.id}`" v-model="selectedTeamId">
                    <option value="">Sin equipo</option>
                    <option v-for="team in teams" :key="team.id" :value="team.id">
                      {{ team.name }}
                    </option>
                  </select>
                  <button type="submit" :disabled="isSaving">Guardar</button>
                </form>
                <p v-if="activeAction === 'team' && teams.length === 0">
                  Crea un equipo arriba para poder asignarlo.
                </p>
                <form v-else-if="activeAction === 'task'" @submit.prevent="assignTask(user)">
                  <label :for="`task-${user.id}`">Nueva tarea para {{ user.username }}</label>
                  <input
                    :id="`task-${user.id}`"
                    v-model.trim="taskTitle"
                    maxlength="200"
                    required
                  >
                  <button type="submit" :disabled="isSaving">Guardar tarea</button>
                </form>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </template>
  </main>
</template>
