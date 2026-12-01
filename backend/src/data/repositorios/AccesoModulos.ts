import { ConexionBD } from '../database/ConexionBD';
import { Modulo } from '../entidades/Modulo';

export class AccesoModulos {
  private get repo() {
    return ConexionBD.getInstancia().dataSource.getRepository(Modulo);
  }

  guardar(m: Modulo): Promise<Modulo> {
    return this.repo.save(m);
  }

  async eliminar(m: Modulo): Promise<void> {
    await this.repo.remove(m);
  }

  buscarPorId(id: string, idProyecto: string): Promise<Modulo | null> {
    return this.repo.findOne({ where: { id, proyecto: { id: idProyecto } } });
  }

  listarPorProyecto(idProyecto: string): Promise<Modulo[]> {
    return this.repo.find({
      where: { proyecto: { id: idProyecto } },
      order: { codigo: 'ASC' },
    });
  }
}
