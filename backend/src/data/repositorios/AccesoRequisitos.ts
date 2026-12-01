import { ConexionBD } from '../database/ConexionBD';
import { Requisito } from '../entidades/Requisito';

export class AccesoRequisitos {
  private get repo() {
    return ConexionBD.getInstancia().dataSource.getRepository(Requisito);
  }

  guardar(r: Requisito): Promise<Requisito> {
    return this.repo.save(r);
  }

  async eliminar(r: Requisito): Promise<void> {
    await this.repo.remove(r);
  }

  buscarPorId(id: string, idProyecto: string): Promise<Requisito | null> {
    return this.repo.findOne({
      where: { id, proyecto: { id: idProyecto } },
      relations: { modulo: true },
    });
  }

  listarPorProyecto(idProyecto: string): Promise<Requisito[]> {
    return this.repo.find({
      where: { proyecto: { id: idProyecto } },
      relations: { modulo: true },
      order: { codigo: 'ASC' },
    });
  }
}
