import type { Request, Response } from 'express';
import type { SesionUsuario } from '../dtos/usuario.dto';
import { GestorRetroalimentacion } from '../servicios/retroalimentacion/GestorRetroalimentacion';

export class ControladorRetroalimentacion {
  constructor(private readonly gestor = new GestorRetroalimentacion()) {}

  async guardar(req: Request, res: Response): Promise<void> {
    const sesion = res.locals.sesion as SesionUsuario;
    const respuesta = await this.gestor.guardarRespuesta(
      req.body,
      sesion.id,
    );
    res.status(201).json({
      id: respuesta.id,
      calificacion: respuesta.calificacion,
      comentario: respuesta.comentario,
      fechaCreacion: respuesta.fechaCreacion,
    });
  }
}
