<script setup lang="ts">
import type { AlarmaItem, TipoAlarma } from '@/services/dashboard'

defineProps<{ alarmas: AlarmaItem[] }>()

const etiquetas: Record<TipoAlarma, string> = {
  SIN_INTEGRANTES: 'Sin integrantes',
  SIN_JEFE: 'Sin jefe de proyecto',
  SIN_EDITOR: 'Sin editor',
}
</script>

<template>
  <section class="alerts-card" aria-live="polite">
    <div class="alerts-header">
      <h3 class="alerts-title">Alertas de consistencia</h3>
      <span class="alerts-badge" :class="{ 'alerts-badge--ok': alarmas.length === 0 }">
        {{ alarmas.length }} {{ alarmas.length === 1 ? 'ALERTA' : 'ALERTAS' }}
      </span>
    </div>

    <p v-if="alarmas.length === 0" class="alerts-empty">
      Tus proyectos no presentan inconsistencias.
    </p>

    <ul v-else class="alerts-list">
      <li v-for="alarma in alarmas" :key="alarma.id" class="alerts-item">
        <span class="alerts-pill">{{ etiquetas[alarma.tipo] }}</span>
        <span class="alerts-message">{{ alarma.mensaje }}</span>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.alerts-card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  padding: 20px 24px;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.03);
}

.alerts-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 14px;
}

.alerts-title {
  margin: 0;
  font-size: 1rem;
  font-weight: 700;
  color: #0f172a;
}

.alerts-badge {
  background: #fef3c7;
  color: #b45309;
  font-size: 0.68rem;
  font-weight: 700;
  padding: 5px 10px;
  border-radius: 6px;
  letter-spacing: 0.04em;
}

.alerts-badge--ok {
  background: #ecfdf5;
  color: #047857;
}

.alerts-empty {
  margin: 0;
  padding: 20px;
  text-align: center;
  font-size: 0.84rem;
  color: #94a3b8;
  background: #f8fafc;
  border-radius: 8px;
}

.alerts-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.alerts-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  background: #fffbeb;
  border: 1px solid #fde68a;
  border-radius: 8px;
  font-size: 0.84rem;
}

.alerts-pill {
  flex-shrink: 0;
  background: #fef3c7;
  color: #b45309;
  font-size: 0.68rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  padding: 3px 9px;
  border-radius: 6px;
}

.alerts-message {
  color: #334155;
}
</style>