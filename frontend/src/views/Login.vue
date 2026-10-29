<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth.store'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const isLoginMode = ref(route.path !== '/registro')
const errorMessage = ref('')
const isLoading = ref(false)

const loginForm = reactive({
  email: '',
  password: ''
})

const registerForm = reactive({
  name: '',
  email: '',
  password: ''
})

const handleLogin = async () => {
  errorMessage.value = ''
  isLoading.value = true
  try {
    const response = await fetch('/api/sesion/login', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        correo: loginForm.email,
        contrasena: loginForm.password,
      }),
    })

    const result = (await response.json().catch(() => ({}))) as { error?: string }
    if (!response.ok) {
      errorMessage.value = result.error ?? 'Credenciales inválidas. Intente nuevamente.'
      return
    }

    await authStore.cargarSesion()
    authStore.establecerMensajeExito('Inicio de sesión correcto.')
    await router.push('/dashboard')
  } catch {
    errorMessage.value = 'No se pudo conectar con el servidor. Intente nuevamente.'
  } finally {
    isLoading.value = false
  }
}

const handleRegister = async () => {
  errorMessage.value = ''
  errorMessage.value = 'El registro será habilitado por un administrador.'
}
</script>

<template>
  <div class="auth-wrapper">
    <main class="auth-center">
      <div class="auth-card">
        <div class="auth-brand">
          <svg class="logo-icon" viewBox="0 0 66 48" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="0" y="13" width="10" height="22" rx="5" fill="#1E463E" />
            <rect x="14" y="2" width="10" height="44" rx="5" fill="#089184" />
            <rect x="28" y="11" width="10" height="26" rx="5" fill="#1E463E" />
            <rect x="42" y="2" width="10" height="44" rx="5" fill="#3BF0EC" />
            <rect x="56" y="13" width="10" height="22" rx="5" fill="#089184" />
          </svg>
        <span class="logo-text">VIBEDOCS</span>
        </div>
        <p class="auth-purpose">Organización y gestión de documentos</p>

        <div class="auth-tabs">
          <button 
            type="button" 
            :class="['tab-btn', { active: isLoginMode }]" 
            @click="isLoginMode = true; errorMessage = ''"
          >
            Iniciar Sesión
          </button>
          <button 
            type="button" 
            :class="['tab-btn', { active: !isLoginMode }]" 
            @click="isLoginMode = false; errorMessage = ''"
          >
            Registrarse
          </button>
        </div>

        <div class="auth-header-copy">
          <h1 class="card-title">{{ isLoginMode ? 'Bienvenido a VibeDocs' : 'Crear una nueva cuenta' }}</h1>
          <p class="card-subtitle">
            {{ isLoginMode ? 'Ingrese sus credenciales para acceder a sus proyectos.' : 'Complete el formulario para registrarse.' }}
          </p>
        </div>

        <div v-if="errorMessage" class="error-banner">
          <svg viewBox="0 0 20 20" fill="currentColor">
            <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd" />
          </svg>
          <span>{{ errorMessage }}</span>
        </div>

        <form v-if="isLoginMode" class="form-content" @submit.prevent="handleLogin">
          <div class="form-group">
            <label class="form-label">Correo Electrónico</label>
            <input 
              v-model="loginForm.email"
              type="email" 
              class="form-input" 
              placeholder="nombre@alumnos.utalca.cl" 
              required
            />
          </div>

          <div class="form-group">
            <div class="label-row">
              <label class="form-label">Contraseña</label>
            </div>
            <input 
              v-model="loginForm.password"
              type="password" 
              class="form-input" 
              placeholder="••••••••" 
              required
            />
          </div>

          <button type="submit" class="submit-btn" :disabled="isLoading">
            <span v-if="!isLoading">Ingresar al Sistema</span>
            <span v-else>Cargando...</span>
          </button>
        </form>

        <form v-else class="form-content" @submit.prevent="handleRegister">
          <div class="form-group">
            <label class="form-label">Nombre Completo</label>
            <input 
              v-model="registerForm.name"
              type="text" 
              class="form-input" 
              placeholder="Ej. Juan Pérez" 
              required
            />
          </div>

          <div class="form-group">
            <label class="form-label">Correo Institucional</label>
            <input 
              v-model="registerForm.email"
              type="email" 
              class="form-input" 
              placeholder="jperez@alumnos.utalca.cl" 
              required
            />
          </div>

          <div class="form-group">
            <label class="form-label">Contraseña</label>
            <input 
              v-model="registerForm.password"
              type="password" 
              class="form-input" 
              placeholder="Mínimo 6 caracteres" 
              required
            />
          </div>

          <button type="submit" class="submit-btn" :disabled="isLoading">
            <span v-if="!isLoading">Crear Cuenta</span>
            <span v-else>Registrando...</span>
          </button>
        </form>
      </div>
    </main>

  </div>
</template>

<style scoped>
.auth-wrapper {
  min-height: 100vh;
  width: 100%;
  display: flex;
  flex-direction: column;
  background-color: #f8fafc;
}

.auth-brand {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.auth-purpose {
  margin: 8px 0 28px;
  text-align: center;
  color: #64748b;
  font-size: 0.85rem;
}

.logo-icon {
  height: 22px;
}

.logo-text {
  font-size: 1.15rem;
  font-weight: 800;
  letter-spacing: 0.05em;
  color: #0f172a;
}

.auth-center {
  flex: 1;
  width: 100%;
  box-sizing: border-box;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 16px;
}

.auth-card {
  width: 100%;
  max-width: 440px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.04), 0 2px 4px -2px rgba(0, 0, 0, 0.03);
  padding: 32px;
}

.auth-tabs {
  display: flex;
  background-color: #f1f5f9;
  border-radius: 8px;
  padding: 4px;
  margin-bottom: 24px;
}

.tab-btn {
  flex: 1;
  padding: 8px;
  font-size: 0.85rem;
  font-weight: 600;
  border: none;
  background: transparent;
  color: #64748b;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}

.tab-btn.active {
  background-color: #ffffff;
  color: #0f172a;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.auth-header-copy {
  margin-bottom: 24px;
}

.card-title {
  font-size: 1.25rem;
  font-weight: 700;
  color: #0f172a;
  margin: 0 0 6px 0;
}

.card-subtitle {
  font-size: 0.85rem;
  color: #64748b;
  margin: 0;
  line-height: 1.4;
}

.error-banner {
  display: flex;
  align-items: center;
  gap: 8px;
  background-color: #fef2f2;
  border: 1px solid #fecaca;
  color: #dc2626;
  padding: 10px 12px;
  border-radius: 6px;
  font-size: 0.82rem;
  margin-bottom: 20px;
}

.error-banner svg {
  width: 18px;
  height: 18px;
  flex-shrink: 0;
}

.form-content {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.form-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.form-label {
  font-size: 0.82rem;
  font-weight: 600;
  color: #334155;
}

.label-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.form-input, .form-select {
  width: 100%;
  padding: 9px 12px;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  font-size: 0.88rem;
  color: #1e293b;
  background-color: #ffffff;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
  box-sizing: border-box;
}

.form-input:focus, .form-select:focus {
  outline: none;
  border-color: #0d9488;
  box-shadow: 0 0 0 3px rgba(13, 148, 136, 0.15);
}

.submit-btn {
  margin-top: 8px;
  width: 100%;
  background-color: #008779;
  color: #ffffff;
  border: none;
  padding: 10px 16px;
  border-radius: 6px;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background-color 0.2s ease;
}

.submit-btn:hover {
  background-color: #007569;
}

.submit-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
}
</style>