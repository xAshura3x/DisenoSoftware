const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const esUuid = (valor: unknown): valor is string =>
  typeof valor === 'string' && UUID.test(valor);

export const esCorreo = (valor: unknown): valor is string =>
  typeof valor === 'string' && CORREO.test(valor.trim());

export const textoNoVacio = (valor: unknown): valor is string =>
  typeof valor === 'string' && valor.trim().length > 0;
