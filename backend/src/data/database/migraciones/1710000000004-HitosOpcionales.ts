import { MigrationInterface, QueryRunner, TableForeignKey } from 'typeorm';

export class HitosOpcionales1710000000004 implements MigrationInterface {
  name = 'HitosOpcionales1710000000004';

  async up(queryRunner: QueryRunner): Promise<void> {
    for (const tableName of ['requisitos_software', 'requisitos_usuario']) {
      const table = await queryRunner.getTable(tableName);
      if (!table) continue;

      const foreignKey = table.foreignKeys.find(
        (key) => key.columnNames.includes('id_hito') && key.referencedTableName === 'hitos',
      );
      if (foreignKey?.onDelete === 'SET NULL') continue;
      if (foreignKey) await queryRunner.dropForeignKey(tableName, foreignKey);

      await queryRunner.createForeignKey(
        tableName,
        new TableForeignKey({
          name: `FK_${tableName}_hito`,
          columnNames: ['id_hito'],
          referencedTableName: 'hitos',
          referencedColumnNames: ['id'],
          onDelete: 'SET NULL',
        }),
      );
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    for (const tableName of ['requisitos_software', 'requisitos_usuario']) {
      const table = await queryRunner.getTable(tableName);
      if (!table) continue;

      const foreignKey = table.foreignKeys.find(
        (key) => key.columnNames.includes('id_hito') && key.referencedTableName === 'hitos',
      );
      if (!foreignKey) continue;
      await queryRunner.dropForeignKey(tableName, foreignKey);
      await queryRunner.createForeignKey(
        tableName,
        new TableForeignKey({
          name: `FK_${tableName}_hito`,
          columnNames: ['id_hito'],
          referencedTableName: 'hitos',
          referencedColumnNames: ['id'],
        }),
      );
    }
  }
}
