import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class FasesProyecto1710000000006 implements MigrationInterface {
  name = 'FasesProyecto1710000000006';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.addColumn(
      'proyectos',
      new TableColumn({
        name: 'fase_actual',
        type: 'varchar',
        length: '50',
        default: "'Definición'",
      }),
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropColumn('proyectos', 'fase_actual');
  }
}
