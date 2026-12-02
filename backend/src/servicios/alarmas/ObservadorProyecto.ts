export type TipoEventoProyecto = 'CREADO' | 'CAMBIADO' | 'ELIMINADO';

export interface EventoProyecto {
  tipo: TipoEventoProyecto;
  idProyecto: string;
}

export interface ObservadorProyecto {
  actualizar(evento: EventoProyecto): Promise<void>;
}