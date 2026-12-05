import { In } from 'typeorm';
import { ConexionBD } from '../database/ConexionBD';
import { Proyecto } from '../entidades/Proyecto';

export class AccesoProyectos {
  private get repo() {
    return ConexionBD.getInstancia().dataSource.getRepository(Proyecto);
  }

  guardar(p: Proyecto): Promise<Proyecto> {
    return this.repo.save(p);
  }

  async eliminar(p: Proyecto): Promise<void> {
    await this.repo.remove(p);
  }

  buscarPorId(id: string): Promise<Proyecto | null> {
    return this.repo.findOne({ where: { id } });
  }

  listarConIntegrantes(ids?: string[]): Promise<Proyecto[]> {
    return this.repo.find({
      where: ids ? { id: In(ids) } : {},
      relations: { participantes: { usuario: true, roles: true }, curso: true },
      order: { nombre: 'ASC' },
    });
  }
}