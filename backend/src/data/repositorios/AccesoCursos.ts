import { In } from 'typeorm';
import { ConexionBD } from '../database/ConexionBD';
import { Curso } from '../entidades/Curso';

export const NOMBRES_CURSOS_PROYECTO = [
  'Metodologías',
  'Requisitos',
  'Diseño',
  'Construcción',
  'Taller',
  'Arquitectura',
  'Pruebas',
] as const;

export class AccesoCursos {
  private get repo() {
    return ConexionBD.getInstancia().dataSource.getRepository(Curso);
  }

  buscarPorId(id: string): Promise<Curso | null> {
    return this.repo.findOneBy({ id });
  }

  buscarPredeterminado(): Promise<Curso | null> {
    return this.repo.findOneBy({ nombre: 'General', semestre: 'Sin definir' });
  }

  listarCursosProyecto(): Promise<Curso[]> {
    return this.repo.find({
      where: { nombre: In([...NOMBRES_CURSOS_PROYECTO]) },
      order: { nombre: 'ASC' },
    });
  }

  buscarPorIds(ids: string[]): Promise<Curso[]> {
    return ids.length ? this.repo.findBy({ id: In(ids) }) : Promise.resolve([]);
  }
}
