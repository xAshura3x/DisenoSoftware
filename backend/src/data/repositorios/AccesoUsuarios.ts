import { ConexionBD } from '../database/ConexionBD';
import { Usuario } from '../entidades/Usuario';

export class AccesoUsuarios {
  private get repo() {
    return ConexionBD.getInstancia().dataSource.getRepository(Usuario);
  }

  guardar(u: Usuario): Promise<Usuario> {
    return this.repo.save(u);
  }

  buscarPorId(id: string): Promise<Usuario | null> {
    return this.repo.findOne({ where: { id } });
  }

  buscarPorCorreo(correo: string, conClave = false): Promise<Usuario | null> {
    const consulta = this.repo.createQueryBuilder('u').where('u.correo = :correo', { correo });
    if (conClave) {
      consulta.addSelect('u.contrasenaHash');
    }
    return consulta.getOne();
  }

  listar(): Promise<Usuario[]> {
    return this.repo.find({ order: { nombre: 'ASC' } });
  }

  contar(): Promise<number> {
    return this.repo.count();
  }
}
