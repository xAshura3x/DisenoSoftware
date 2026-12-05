import { ConexionBD } from '../database/ConexionBD';
import { Retroalimentacion } from '../entidades/Retroalimentacion';

export class AccesoRetroalimentacion {
  private get repo() {
    return ConexionBD.getInstancia().dataSource.getRepository(Retroalimentacion);
  }

  guardar(respuesta: Retroalimentacion): Promise<Retroalimentacion> {
    return this.repo.save(respuesta);
  }
}
