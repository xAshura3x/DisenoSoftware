import { ConexionBD } from '../database/ConexionBD';
import { CasoPrueba } from '../entidades/CasoPrueba';

export class AccesoCasosPrueba {
  private get repo() {
    return ConexionBD.getInstancia().dataSource.getRepository(CasoPrueba);
  }

  guardar(c: CasoPrueba): Promise<CasoPrueba> {
    return this.repo.save(c);
  }

  async eliminar(c: CasoPrueba): Promise<void> {
    await this.repo.remove(c);
  }

  buscarPorId(id: string, idProyecto: string): Promise<CasoPrueba | null> {
    return this.repo.findOne({
      where: { id, proyecto: { id: idProyecto } },
      relations: { requisito: true },
    });
  }

  listarPorProyecto(idProyecto: string): Promise<CasoPrueba[]> {
    return this.repo.find({
      where: { proyecto: { id: idProyecto } },
      relations: { requisito: true },
      order: { codigo: 'ASC' },
    });
  }
}
