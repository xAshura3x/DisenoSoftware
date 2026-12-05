export interface RespuestaRetroalimentacion {
  calificacion: number
  comentario: string
}

export async function guardarRetroalimentacion(
  respuesta: RespuestaRetroalimentacion,
): Promise<void> {
  const response = await fetch('/api/retroalimentaciones', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(respuesta),
  })
  const result = await response.json().catch(() => ({})) as { error?: string }
  if (!response.ok) {
    throw new Error(result.error ?? 'No se pudo guardar la retroalimentación.')
  }
}
