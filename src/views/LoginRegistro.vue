<script setup lang="ts">
import { ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'

type AuthResponse = {
  error?: string
}

const router = useRouter()
const route = useRoute()
const isRegistering = ref(false)
const username = ref('')
const password = ref('')
const confirmPassword = ref('')
const errorMessage = ref('')
const isSubmitting = ref(false)

function switchMode() {
  isRegistering.value = !isRegistering.value
  errorMessage.value = ''
  password.value = ''
  confirmPassword.value = ''
}

async function submitCredentials() {
  errorMessage.value = ''

  if (isRegistering.value && password.value !== confirmPassword.value) {
    errorMessage.value = 'Las contraseñas no coinciden.'
    return
  }

  isSubmitting.value = true

  try {
    const endpoint = isRegistering.value ? '/api/auth/register' : '/api/auth/login'
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({
        username: username.value,
        password: password.value,
        confirmPassword: confirmPassword.value,
      }),
    })

    const result = (await response.json()) as AuthResponse

    if (!response.ok) {
      errorMessage.value = result.error ?? 'No se pudo procesar la solicitud.'
      return
    }

    const redirect = route.query.redirect
    const destination =
      typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')
        ? redirect
        : { name: 'user-management' }
    await router.push(destination)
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
        <label for="username">Usuario</label>
        <input
          id="username"
          v-model.trim="username"
          type="text"
          placeholder="osvaldo123"
          autocomplete="username"
          minlength="3"
          maxlength="32"
          pattern="[A-Za-z0-9._-]{3,32}"
          title="Usa entre 3 y 32 letras, números, puntos, guiones o guiones bajos."
          required
        >
      </div>

      <div>
        <label for="password">Contraseña</label>
        <input
          id="password"
          v-model="password"
          type="password"
          placeholder="Contraseña"
          :autocomplete="isRegistering ? 'new-password' : 'current-password'"
          minlength="8"
          maxlength="72"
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
