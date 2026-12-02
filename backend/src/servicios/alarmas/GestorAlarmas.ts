import type { Proyecto } from '../../data/entidades/Proyecto';
import { ROL_JEFE_PROYECTO } from '../../data/entidades/Rol';
import { AccesoProyectos } from '../../data/repositorios/AccesoProyectos';
import type { Alarma, TipoAlarma } from './Alarma';
import type { EventoProyecto, ObservadorProyecto } from './ObservadorProyecto';

export class GestorAlarmas implements ObservadorProyecto {
  private static instancia?: GestorAlarmas;
  private readonly alarmasActivas = new Map<string, Alarma[]>();

  private constructor(private readonly accesoProyectos = new AccesoProyectos()) {}

  static getInstancia(): GestorAlarmas {
    return (this.instancia ??= new GestorAlarmas());
  }

  async actualizar(evento: EventoProyecto): Promise<void> {
    if (evento.tipo === 'ELIMINADO') {
      this.alarmasActivas.delete(evento.idProyecto);
      return;
    }
    const [proyecto] = await this.accesoProyectos.listarConIntegrantes([evento.idProyecto]);
    if (proyecto) {
      this.evaluarInconsistencias(proyecto);
    }
  }

  evaluarInconsistencias(proyecto: Proyecto): Alarma[] {
    const participantes = proyecto.participantes ?? [];
    const alarmas: Alarma[] = [];
    const agregar = (tipo: TipoAlarma, mensaje: string) =>
      alarmas.push({
        id: `${proyecto.id}:${tipo}`,
        tipo,
        mensaje,
        idProyecto: proyecto.id,
        nombreProyecto: proyecto.nombre,
      });

    if (participantes.length === 0) {
      agregar('SIN_INTEGRANTES', `El proyecto "${proyecto.nombre}" no tiene integrantes`);
    } else {
      if (!participantes.some((p) => p.roles?.some((r) => r.nombre === ROL_JEFE_PROYECTO))) {
        agregar('SIN_JEFE', `El proyecto "${proyecto.nombre}" no tiene jefe de proyecto`);
      }
      if (!participantes.some((p) => p.permiso === 'EDITOR')) {
        agregar('SIN_EDITOR', `Nadie en "${proyecto.nombre}" tiene permiso de editor`);
      }
    }

    this.alarmasActivas.set(proyecto.id, alarmas);
    return alarmas;
  }

  obtenerAlarmasPorProyecto(proyecto: Proyecto): Alarma[] {
    return this.alarmasActivas.get(proyecto.id) ?? this.evaluarInconsistencias(proyecto);
  }
}