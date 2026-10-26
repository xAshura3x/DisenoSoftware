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
import { GestorUsuarios } from '../usuarios/GestorUsuarios';

export class FachadaProyecto {
  constructor(
    private readonly gestorUsuarios = new GestorUsuarios(),
    private readonly accesoProyectos = new AccesoProyectos(),
    private readonly accesoParticipaciones = new AccesoParticipaciones(),
    private readonly accesoRoles = new AccesoRoles(),
  ) {}

  async crearProyecto(dto: ProyectoDTO): Promise<Proyecto> {
    if (!textoNoVacio(dto?.nombre)) {
      throw new ErrorNegocio('El nombre del proyecto es obligatorio');
    }
    const proyecto = new Proyecto();
    proyecto.nombre = dto.nombre.trim();
    proyecto.descripcion = textoNoVacio(dto.descripcion) ? dto.descripcion.trim() : null;
    return this.accesoProyectos.guardar(proyecto);
  }

  async eliminarProyecto(idProyecto: string): Promise<void> {
    const proyecto = await this.obtenerProyecto(idProyecto);
    await this.accesoProyectos.eliminar(proyecto);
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
    return this.accesoParticipaciones.guardar(participacion);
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
    return { totalProyectos: proyectos.length, totalUsuarios, proyectos };
  }

  obtenerUsuario(id: string) {
    return this.gestorUsuarios.obtenerPorId(id);
  }
}