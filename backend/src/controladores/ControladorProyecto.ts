import type { Request, Response } from 'express';
import {
  aIntegranteDTO,
  aProyectoResumenDTO,
  aRolDTO,
} from '../dtos/proyecto.dto';
import type { SesionUsuario } from '../dtos/usuario.dto';
import { FachadaProyecto } from '../servicios/proyectos/FachadaProyecto';

export class ControladorProyecto {
  constructor(private readonly fachada = new FachadaProyecto()) {}

  async crearProyecto(req: Request, res: Response): Promise<void> {
    const proyecto = await this.fachada.crearProyecto(req.body ?? {});
    res.status(201).json({
      id: proyecto.id,
      nombre: proyecto.nombre,
      descripcion: proyecto.descripcion ?? null,
    });
  }

  async eliminarProyecto(req: Request, res: Response): Promise<void> {
    await this.fachada.eliminarProyecto(String(req.params.id));
    res.status(204).end();
  }

  async listarProyectos(_req: Request, res: Response): Promise<void> {
    const proyectos = await this.fachada.listarProyectos(res.locals.sesion as SesionUsuario);
    res.json(proyectos.map(aProyectoResumenDTO));
  }

  async asignarMiembro(req: Request, res: Response): Promise<void> {
    const participacion = await this.fachada.asignarIntegrante(
      String(req.params.id),
      req.body ?? {},
    );
    res.status(201).json(aIntegranteDTO(participacion));
  }

  async listarIntegrantes(req: Request, res: Response): Promise<void> {
    const integrantes = await this.fachada.listarIntegrantes(
      String(req.params.id),
      res.locals.sesion as SesionUsuario,
    );
    res.json(integrantes.map(aIntegranteDTO));
  }

  async listarRoles(_req: Request, res: Response): Promise<void> {
    const roles = await this.fachada.listarRoles();
    res.json(roles.map(aRolDTO));
  }

  async obtenerDashboard(_req: Request, res: Response): Promise<void> {
    const sesion = res.locals.sesion as SesionUsuario;
    const [usuario, resumen] = await Promise.all([
      this.fachada.obtenerUsuario(sesion.id),
      this.fachada.obtenerResumenInicio(sesion),
    ]);
    res.json({
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        correo: usuario.correo,
        esAdministrador: usuario.esAdministrador,
      },
      resumen: {
        proyectosActivos: resumen.proyectos.length,
        totalUsuarios: resumen.totalUsuarios,
        alertasInconsistencias: resumen.alarmas.length,
        tareasAsignadas: null,
      },
      alarmas: resumen.alarmas,
      proyectos: resumen.proyectos.map((proyecto) => {
        const dto = aProyectoResumenDTO(proyecto);
        return {
          ...dto,
          miembrosCount: dto.totalIntegrantes,
          faseActual: 'Sin definir',
          estado: 'Activo',
          miRol: null,
          integrantes: sesion.esAdministrador
            ? (proyecto.participantes ?? []).map((participante) => ({
                id: participante.id,
                nombre: participante.usuario.nombre,
                rolAsignado: participante.roles.map((rol) => rol.nombre).join(', ') || 'Integrante',
                permiso: participante.permiso,
              }))
            : [],
        };
      }),
    });
  }
}
