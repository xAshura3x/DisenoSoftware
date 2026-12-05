export type TipoAlarma =
  | 'REQUISITO_SIN_HITO'
  | 'REQUISITO_SIN_CASOS_PRUEBA';

export interface Alarma {
  id: string;
  idElemento: string;
  tipo: TipoAlarma;
  mensaje: string;
}