import { Retroalimentacion } from '../../data/entidades/Retroalimentacion';
import { Usuario } from '../../data/entidades/Usuario';
import { AccesoRetroalimentacion } from '../../data/repositorios/AccesoRetroalimentacion';
import { ErrorNegocio } from '../../utilidades/ErrorNegocio';

export interface RespuestaEncuesta {
  calificacion: number;
  comentario: string;
}

export class GestorRetroalimentacion {
  constructor(private readonly acceso = new AccesoRetroalimentacion()) {}

  guardarRespuesta(respuesta: RespuestaEncuesta, idUsuario: string): Promise<Retroalimentacion> {
    if (!respuesta || !Number.isInteger(respuesta.calificacion) ||
      respuesta.calificacion < 1 || respuesta.calificacion > 5) {
      throw new ErrorNegocio('La calificación debe ser un número entero entre 1 y 5');
    }

    const comentario = typeof respuesta.comentario === 'string'
      ? respuesta.comentario.trim()
      : '';
    if (!comentario) {
      throw new ErrorNegocio('El comentario es obligatorio');
    }
    if (comentario.length > 2000) {
      throw new ErrorNegocio('El comentario no puede superar los 2000 caracteres');
    }

    const retroalimentacion = new Retroalimentacion();
    retroalimentacion.calificacion = respuesta.calificacion;
    retroalimentacion.comentario = comentario;
    retroalimentacion.usuario = Object.assign(new Usuario(), { id: idUsuario });
    return this.acceso.guardar(retroalimentacion);
  }
}
