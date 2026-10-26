import { In } from 'typeorm';
import { ConexionBD } from '../database/ConexionBD';
import { Rol } from '../entidades/Rol';

export class AccesoRoles {
  private get repo() {
    return ConexionBD.getInstancia().dataSource.getRepository(Rol);
  }

  listar(): Promise<Rol[]> {
    return this.repo.find({ order: { nombre: 'ASC' } });
  }

  buscarPorIds(ids: string[]): Promise<Rol[]> {
    return this.repo.find({ where: { id: In(ids) } });
  }
}
