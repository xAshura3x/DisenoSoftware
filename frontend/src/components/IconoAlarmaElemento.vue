<script setup lang="ts">
import { computed } from 'vue'
import type { AlarmaItem } from '@/services/elementos'

const props = defineProps<{ alarmas: AlarmaItem[] }>()

const mensaje = computed(() => props.alarmas.map((alarma) => alarma.mensaje).join('\n'))
</script>

<template>
  <span
    v-if="alarmas.length > 0"
    class="element-alert"
    role="img"
    :aria-label="`Inconsistencias: ${mensaje}`"
    :title="mensaje"
  >!</span>
</template>

<style scoped>
.element-alert {
  display: inline-flex;
  flex: 0 0 17px;
  width: 17px;
  height: 17px;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: #fee2e2;
  color: #b91c1c;
  font-size: 0.72rem;
  font-weight: 800;
  line-height: 1;
  cursor: help;
}
</style>
