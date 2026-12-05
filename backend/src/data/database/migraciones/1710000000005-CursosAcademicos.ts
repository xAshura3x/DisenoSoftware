import { MigrationInterface, QueryRunner } from 'typeorm';

const nombresCursos = ['Metodologías', 'Requisitos', 'Diseño', 'Construcción', 'Taller'];

export class CursosAcademicos1710000000005 implements MigrationInterface {
  name = 'CursosAcademicos1710000000005';

  async up(queryRunner: QueryRunner): Promise<void> {
    for (const nombre of nombresCursos) {
      await queryRunner.query(
        `INSERT INTO cursos (nombre, semestre)
         SELECT $1::varchar, 'Sin definir'
         WHERE NOT EXISTS (
           SELECT 1 FROM cursos WHERE nombre = $1::varchar AND semestre = 'Sin definir'
         )`,
        [nombre],
      );
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM cursos
       WHERE nombre = ANY($1) AND semestre = 'Sin definir'
         AND NOT EXISTS (SELECT 1 FROM proyectos WHERE proyectos.id_curso = cursos.id)
         AND NOT EXISTS (
           SELECT 1 FROM curso_usuarios WHERE curso_usuarios.id_curso = cursos.id
         )`,
      [nombresCursos],
    );
  }
}
