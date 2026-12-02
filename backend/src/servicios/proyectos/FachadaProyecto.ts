import type { AsignarIntegranteDTO, ProyectoDTO } from '../../dtos/proyecto.dto';
import type { SesionUsuario } from '../../dtos/usuario.dto';
import { PERMISOS, ParticipacionProyecto } from '../../data/entidades/ParticipacionProyecto';
import { Proyecto } from '../../data/entidades/Proyecto';
import type { Rol } from '../../data/entidades/Rol';
import { AccesoParticipaciones } from '../../data/repositorios/AccesoParticipaciones';
import { AccesoProyectos } from '../../data/repositorios/AccesoProyectos';
import { AccesoRoles } from '../../data/repositorios/AccesoRoles';
import { ErrorNegocio } from '../../utilidades/ErrorNegocio';
import { esUuid, textoNoVacio } from '../../utilidades/validaciones';
import type { Alarma } from '../alarmas/Alarma';
import { GestorAlarmas } from '../alarmas/GestorAlarmas';
import type { EventoProyecto, ObservadorProyecto } from '../alarmas/ObservadorProyecto';
import { GestorUsuarios } from '../usuarios/GestorUsuarios';

export class FachadaProyecto {
  private readonly observadores: ObservadorProyecto[] = [];

  constructor(
    private readonly gestorUsuarios = new GestorUsuarios(),
    private readonly accesoProyectos = new AccesoProyectos(),
    private readonly accesoParticipaciones = new AccesoParticipaciones(),
    private readonly accesoRoles = new AccesoRoles(),
    private readonly gestorAlarmas = GestorAlarmas.getInstancia(),
  ) {
    this.suscribir(this.gestorAlarmas);
  }

  suscribir(o: ObservadorProyecto): void {
    if (!this.observadores.includes(o)) this.observadores.push(o);
  }

  desuscribir(o: ObservadorProyecto): void {
    const i = this.observadores.indexOf(o);
    if (i >= 0) this.observadores.splice(i, 1);
  }

  private async notificar(evento: EventoProyecto): Promise<void> {
    for (const o of this.observadores) {
      try {
        await o.actualizar(evento);
      } catch (error) {
        // una alarma fallida no debe romper la operación principal
        console.error('Error al notificar al observador:', error);
      }
    }
  }

  async crearProyecto(dto: ProyectoDTO): Promise<Proyecto> {
    if (!textoNoVacio(dto?.nombre)) {
      throw new ErrorNegocio('El nombre del proyecto es obligatorio');
    }
    const proyecto = new Proyecto();
    proyecto.nombre = dto.nombre.trim();
    proyecto.descripcion = textoNoVacio(dto.descripcion) ? dto.descripcion.trim() : null;
    const guardado = await this.accesoProyectos.guardar(proyecto);
    await this.notificar({ tipo: 'CREADO', idProyecto: guardado.id });
    return guardado;
  }

  async eliminarProyecto(idProyecto: string): Promise<void> {
    const proyecto = await this.obtenerProyecto(idProyecto);
    await this.accesoProyectos.eliminar(proyecto);
    await this.notificar({ tipo: 'ELIMINADO', idProyecto });
  }

  async listarProyectos(sesion: SesionUsuario): Promise<Proyecto[]> {
    if (sesion.esAdministrador) {
      return this.accesoProyectos.listarConIntegrantes();
    }
    const participaciones = await this.accesoParticipaciones.obtenerPorUsuario(sesion.id);
    if (participaciones.length === 0) {
      return [];
    }
    return this.accesoProyectos.listarConIntegrantes(participaciones.map((p) => p.proyecto.id));
  }

  async asignarIntegrante(
    idProyecto: string,
    dto: AsignarIntegranteDTO,
  ): Promise<ParticipacionProyecto> {
    const proyecto = await this.obtenerProyecto(idProyecto);
    const usuario = await this.gestorUsuarios.obtenerPorId(dto?.idUsuario);
    const roles = await this.obtenerRoles(dto.idsRoles);

    const permiso = dto.permiso ?? 'LECTURA';
    if (!PERMISOS.includes(permiso)) {
      throw new ErrorNegocio(`El permiso debe ser uno de: ${PERMISOS.join(', ')}`);
    }

    if (await this.accesoParticipaciones.buscarPorProyectoYUsuario(proyecto.id, usuario.id)) {
      throw new ErrorNegocio('El usuario ya es integrante de este proyecto', 409);
    }

    const participacion = new ParticipacionProyecto();
    participacion.proyecto = proyecto;
    participacion.usuario = usuario;
    participacion.roles = roles;
    participacion.permiso = permiso;
    const guardada = await this.accesoParticipaciones.guardar(participacion);
    await this.notificar({ tipo: 'CAMBIADO', idProyecto: proyecto.id });
    return guardada;
  }

  async listarIntegrantes(
    idProyecto: string,
    sesion: SesionUsuario,
  ): Promise<ParticipacionProyecto[]> {
    const proyecto = await this.obtenerProyecto(idProyecto);
    const integrantes = await this.accesoParticipaciones.obtenerPorProyecto(proyecto.id);
    const esIntegrante = integrantes.some((i) => i.usuario.id === sesion.id);
    if (!sesion.esAdministrador && !esIntegrante) {
      throw new ErrorNegocio('No tienes acceso a este proyecto', 403);
    }
    return integrantes;
  }

  listarRoles(): Promise<Rol[]> {
    return this.accesoRoles.listar();
  }

  private async obtenerProyecto(id: unknown): Promise<Proyecto> {
    const proyecto = esUuid(id) ? await this.accesoProyectos.buscarPorId(id) : null;
    if (!proyecto) {
      throw new ErrorNegocio('Proyecto no encontrado', 404);
    }
    return proyecto;
  }

  private async obtenerRoles(ids: unknown): Promise<Rol[]> {
    if (!Array.isArray(ids) || ids.length === 0) {
      throw new ErrorNegocio('Debes asignar al menos un rol');
    }
    if (!ids.every(esUuid)) {
      throw new ErrorNegocio('Alguno de los roles no es válido');
    }
    const unicos = [...new Set(ids)];
    const roles = await this.accesoRoles.buscarPorIds(unicos);
    if (roles.length !== unicos.length) {
      throw new ErrorNegocio('Alguno de los roles no existe');
    }
    return roles;
  }

  async obtenerResumenInicio(sesion: SesionUsuario) {
    const proyectos = await this.listarProyectos(sesion);
    const totalUsuarios = sesion.esAdministrador
      ? await this.gestorUsuarios.contarUsuarios()
      : null;
    // Se recalcula con los proyectos recién cargados: así el resultado es correcto
    // aunque haya varias instancias del servidor (el estado en memoria es por instancia).
    const alarmas: Alarma[] = proyectos.flatMap((p) =>
      this.gestorAlarmas.evaluarInconsistencias(p),
    );
    return { totalProyectos: proyectos.length, totalUsuarios, proyectos, alarmas };
  }

  obtenerUsuario(id: string) {
    return this.gestorUsuarios.obtenerPorId(id);
  }
}