import { ConexionBD } from '../database/ConexionBD';
import { ParticipacionProyecto } from '../entidades/ParticipacionProyecto';

export class AccesoParticipaciones {
  private get repo() {
    return ConexionBD.getInstancia().dataSource.getRepository(ParticipacionProyecto);
  }

  guardar(p: ParticipacionProyecto): Promise<ParticipacionProyecto> {
    return this.repo.save(p);
  }

  obtenerPorProyecto(idProyecto: string): Promise<ParticipacionProyecto[]> {
    return this.repo.find({
      where: { proyecto: { id: idProyecto } },
      relations: { usuario: true, roles: true },
      order: { fechaIngreso: 'ASC' },
    });
  }

  obtenerPorUsuario(idUsuario: string): Promise<ParticipacionProyecto[]> {
    return this.repo.find({
      where: { usuario: { id: idUsuario } },
      relations: { proyecto: true },
    });
  }

  buscarPorProyectoYUsuario(
    idProyecto: string,
    idUsuario: string,
  ): Promise<ParticipacionProyecto | null> {
    return this.repo.findOne({
      where: { proyecto: { id: idProyecto }, usuario: { id: idUsuario } },
      relations: { roles: true },
    });
  }

  buscarPorIdYProyecto(id: string, idProyecto: string): Promise<ParticipacionProyecto | null> {
    return this.repo.findOne({
      where: { id, proyecto: { id: idProyecto } },
      relations: { usuario: true, roles: true, proyecto: true },
    });
  }
}
