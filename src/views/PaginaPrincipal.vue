<script setup lang="ts">
import { useRouter } from 'vue-router'

const router = useRouter()
</script>

<template>
  <main>
    <h1>Página principal</h1>
    <p>Selecciona a dónde quieres ir:</p>

    <button type="button" @click="router.push({ name: 'login' })">Login / Registro</button>
    <button type="button" @click="router.push({ name: 'user-management' })">
      Gestión de usuarios
    </button>
  </main>
</template>
