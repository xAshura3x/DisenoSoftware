<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'

type AuthResponse = {
  error?: string
}

const router = useRouter()
const isRegistering = ref(false)
const correo = ref('')
const contrasena = ref('')
const confirmPassword = ref('')
const errorMessage = ref('')
const isSubmitting = ref(false)

function switchMode() {
  isRegistering.value = !isRegistering.value
  errorMessage.value = ''
  contrasena.value = ''
  confirmPassword.value = ''
}

async function submitCredentials() {
  errorMessage.value = ''

  if (isRegistering.value && contrasena.value !== confirmPassword.value) {
    errorMessage.value = 'Las contraseñas no coinciden.'
    return
  }

  isSubmitting.value = true

  try {
    if (isRegistering.value) {
      errorMessage.value = 'El registro será habilitado por un administrador.'
      return
    }

    const endpoint = '/api/sesion/login'
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        correo: correo.value,
        contrasena: contrasena.value,
      }),
    })

    const result = (await response.json()) as AuthResponse

    if (!response.ok) {
      errorMessage.value = result.error ?? 'No se pudo procesar la solicitud.'
      return
    }

    await router.push({ name: 'dashboard' })
  } catch {
    errorMessage.value = 'No se pudo conectar con el servidor. Inténtalo nuevamente.'
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <main>
    <h1>{{ isRegistering ? 'Crear cuenta' : 'Iniciar sesión' }}</h1>

    <form @submit.prevent="submitCredentials">
      <div>
        <label for="correo">Correo</label>
        <input
          id="correo"
          v-model.trim="correo"
          type="email"
          placeholder="usuario@ejemplo.com"
          autocomplete="email"
          required
        >
      </div>

      <div>
        <label for="contrasena">Contraseña</label>
        <input
          id="contrasena"
          v-model="contrasena"
          type="password"
          placeholder="Contraseña"
          :autocomplete="isRegistering ? 'new-password' : 'current-password'"
          minlength="8"
          required
        >
      </div>

      <div v-if="isRegistering">
        <label for="confirm-password">Confirma tu contraseña</label>
        <input
          id="confirm-password"
          v-model="confirmPassword"
          type="password"
          placeholder="Repite tu contraseña"
          autocomplete="new-password"
          minlength="8"
          maxlength="72"
          required
        >
      </div>

      <p v-if="errorMessage" role="alert">{{ errorMessage }}</p>

      <button type="submit" :disabled="isSubmitting">
        {{ isSubmitting ? 'Procesando…' : isRegistering ? 'Crear cuenta' : 'Iniciar sesión' }}
      </button>
    </form>

    <p v-if="!isRegistering">
      ¿No tienes cuenta?
      <button type="button" @click="switchMode">Regístrate</button>
    </p>
    <p v-else>
      ¿Ya tienes cuenta?
      <button type="button" @click="switchMode">Inicia sesión</button>
    </p>

    <RouterLink to="/">Volver a la página principal</RouterLink>
  </main>
</template>
