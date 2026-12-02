export type TipoAlarma = 'SIN_INTEGRANTES' | 'SIN_JEFE' | 'SIN_EDITOR';

export interface Alarma {
  id: string;
  tipo: TipoAlarma;
  mensaje: string;
  idProyecto: string;
  nombreProyecto: string;
}