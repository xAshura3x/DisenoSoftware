import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableColumn,
  TableForeignKey,
  TableUnique,
} from 'typeorm';

const idColumna = {
  name: 'id',
  type: 'uuid',
  isPrimary: true,
  default: 'gen_random_uuid()',
};

const columnasElemento = [
  { name: 'nombre', type: 'varchar', length: '150' },
  { name: 'identificador', type: 'varchar', length: '50' },
  { name: 'descripcion', type: 'text' },
  { name: 'id_proyecto', type: 'uuid' },
];

export class AlinearModeloElementos1710000000002 implements MigrationInterface {
  name = 'AlinearModeloElementos1710000000002';

  async up(queryRunner: QueryRunner): Promise<void> {
    const modulos = await queryRunner.getTable('modulos');
    if (modulos) {
      const unique = modulos.uniques.find((item) => item.columnNames.includes('codigo'));
      if (unique) await queryRunner.dropUniqueConstraint('modulos', unique);
      const proyectoFk = modulos.foreignKeys.find((item) => item.columnNames.includes('proyectoId'));
      if (proyectoFk) await queryRunner.dropForeignKey('modulos', proyectoFk);
      await queryRunner.renameColumn('modulos', 'codigo', 'identificador');
      await queryRunner.renameColumn('modulos', 'proyectoId', 'id_proyecto');
      await queryRunner.addColumn('modulos', new TableColumn({
        name: 'costo',
        type: 'int',
        default: 0,
      }));
      await queryRunner.addColumn('modulos', new TableColumn({
        name: 'prioridad',
        type: 'varchar',
        default: "'MEDIA'",
      }));
      await queryRunner.createUniqueConstraint(
        'modulos',
        new TableUnique({
          name: 'UQ_modulos_proyecto_identificador',
          columnNames: ['id_proyecto', 'identificador'],
        }),
      );
      await queryRunner.createForeignKey(
        'modulos',
        new TableForeignKey({
          name: 'FK_modulos_proyecto_base',
          columnNames: ['id_proyecto'],
          referencedTableName: 'proyectos',
          referencedColumnNames: ['id'],
          onDelete: 'CASCADE',
        }),
      );
    }

    const casos = await queryRunner.getTable('casos_prueba');
    if (casos) {
      const unique = casos.uniques.find((item) => item.columnNames.includes('codigo'));
      if (unique) await queryRunner.dropUniqueConstraint('casos_prueba', unique);
      const proyectoFk = casos.foreignKeys.find((item) => item.columnNames.includes('proyectoId'));
      if (proyectoFk) await queryRunner.dropForeignKey('casos_prueba', proyectoFk);
      await queryRunner.renameColumn('casos_prueba', 'codigo', 'identificador');
      await queryRunner.renameColumn('casos_prueba', 'proyectoId', 'id_proyecto');
      await queryRunner.addColumn('casos_prueba', new TableColumn({
        name: 'resultadoAceptable',
        type: 'varchar',
        default: "''",
      }));
      await queryRunner.addColumn('casos_prueba', new TableColumn({
        name: 'resultadoOptimo',
        type: 'varchar',
        default: "''",
      }));
      await queryRunner.addColumn('casos_prueba', new TableColumn({
        name: 'id_requisito_software',
        type: 'uuid',
        isNullable: true,
      }));
      await queryRunner.createUniqueConstraint(
        'casos_prueba',
        new TableUnique({
          name: 'UQ_casos_prueba_proyecto_identificador',
          columnNames: ['id_proyecto', 'identificador'],
        }),
      );
      await queryRunner.createForeignKeys('casos_prueba', [
        new TableForeignKey({
          name: 'FK_casos_prueba_proyecto_base',
          columnNames: ['id_proyecto'],
          referencedTableName: 'proyectos',
          referencedColumnNames: ['id'],
          onDelete: 'CASCADE',
        }),
      ]);
    }

    await queryRunner.createTable(
      new Table({
        name: 'hitos',
        columns: [idColumna, ...columnasElemento],
      }),
    );
    await queryRunner.createTable(
      new Table({
        name: 'tipos_usuario',
        columns: [
          idColumna,
          ...columnasElemento,
          { name: 'cantidad', type: 'int' },
          { name: 'muestraUsuarios', type: 'varchar' },
        ],
      }),
    );
    await queryRunner.createTable(
      new Table({
        name: 'requisitos_usuario',
        columns: [
          idColumna,
          ...columnasElemento,
          { name: 'fuente', type: 'varchar', length: '100' },
          { name: 'costo', type: 'int', default: 0 },
          { name: 'estabilidad', type: 'varchar', length: '50' },
          { name: 'prioridad', type: 'varchar', length: '50' },
          { name: 'estado', type: 'varchar', length: '50' },
          { name: 'tipo', type: 'varchar', length: '50' },
          { name: 'id_hito', type: 'uuid', isNullable: true },
        ],
      }),
    );
    await queryRunner.createTable(
      new Table({
        name: 'requisitos_software',
        columns: [
          idColumna,
          ...columnasElemento,
          { name: 'fuente', type: 'varchar', length: '100' },
          { name: 'costo', type: 'int', default: 0 },
          { name: 'estabilidad', type: 'varchar', length: '50' },
          { name: 'prioridad', type: 'varchar', length: '50' },
          { name: 'estado', type: 'varchar', length: '50' },
          { name: 'tipo', type: 'varchar', length: '50' },
          { name: 'id_hito', type: 'uuid' },
          { name: 'id_modulo', type: 'uuid', isNullable: true },
        ],
      }),
    );

    await queryRunner.createTable(
      new Table({
        name: 'req_usuario_tipos_usuario',
        columns: [
          { name: 'id_requisito_usuario', type: 'uuid', isPrimary: true },
          { name: 'id_tipo_usuario', type: 'uuid', isPrimary: true },
        ],
      }),
    );
    await queryRunner.createTable(
      new Table({
        name: 'req_software_req_usuario',
        columns: [
          { name: 'id_requisito_software', type: 'uuid', isPrimary: true },
          { name: 'id_requisito_usuario', type: 'uuid', isPrimary: true },
        ],
      }),
    );
    await queryRunner.createTable(
      new Table({
        name: 'req_software_tipos_usuario',
        columns: [
          { name: 'id_requisito_software', type: 'uuid', isPrimary: true },
          { name: 'id_tipo_usuario', type: 'uuid', isPrimary: true },
        ],
      }),
    );
    await queryRunner.createTable(
      new Table({
        name: 'casos_prueba_tipos_usuario',
        columns: [
          { name: 'id_caso_prueba', type: 'uuid', isPrimary: true },
          { name: 'id_tipo_usuario', type: 'uuid', isPrimary: true },
        ],
      }),
    );

    await queryRunner.createForeignKeys('hitos', [
      new TableForeignKey({
        name: 'FK_hitos_proyecto',
        columnNames: ['id_proyecto'],
        referencedTableName: 'proyectos',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    ]);
    await queryRunner.createForeignKeys('tipos_usuario', [
      new TableForeignKey({
        name: 'FK_tipos_usuario_proyecto',
        columnNames: ['id_proyecto'],
        referencedTableName: 'proyectos',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    ]);
    await queryRunner.createForeignKeys('requisitos_usuario', [
      new TableForeignKey({
        name: 'FK_requisitos_usuario_proyecto',
        columnNames: ['id_proyecto'],
        referencedTableName: 'proyectos',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
      new TableForeignKey({
        name: 'FK_requisitos_usuario_hito',
        columnNames: ['id_hito'],
        referencedTableName: 'hitos',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      }),
    ]);
    await queryRunner.createForeignKeys('requisitos_software', [
      new TableForeignKey({
        name: 'FK_requisitos_software_proyecto',
        columnNames: ['id_proyecto'],
        referencedTableName: 'proyectos',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
      new TableForeignKey({
        name: 'FK_requisitos_software_hito',
        columnNames: ['id_hito'],
        referencedTableName: 'hitos',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      }),
      new TableForeignKey({
        name: 'FK_requisitos_software_modulo',
        columnNames: ['id_modulo'],
        referencedTableName: 'modulos',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      }),
    ]);
    await queryRunner.createForeignKeys('req_usuario_tipos_usuario', [
      new TableForeignKey({
        name: 'FK_req_usuario_tipos_usuario_requisito',
        columnNames: ['id_requisito_usuario'],
        referencedTableName: 'requisitos_usuario',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
      new TableForeignKey({
        name: 'FK_req_usuario_tipos_usuario_tipo',
        columnNames: ['id_tipo_usuario'],
        referencedTableName: 'tipos_usuario',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    ]);
    await queryRunner.createForeignKeys('req_software_req_usuario', [
      new TableForeignKey({
        name: 'FK_req_software_req_usuario_software',
        columnNames: ['id_requisito_software'],
        referencedTableName: 'requisitos_software',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
      new TableForeignKey({
        name: 'FK_req_software_req_usuario_usuario',
        columnNames: ['id_requisito_usuario'],
        referencedTableName: 'requisitos_usuario',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    ]);
    await queryRunner.createForeignKeys('req_software_tipos_usuario', [
      new TableForeignKey({
        name: 'FK_req_software_tipos_usuario_software',
        columnNames: ['id_requisito_software'],
        referencedTableName: 'requisitos_software',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
      new TableForeignKey({
        name: 'FK_req_software_tipos_usuario_tipo',
        columnNames: ['id_tipo_usuario'],
        referencedTableName: 'tipos_usuario',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    ]);
    await queryRunner.createForeignKeys('casos_prueba_tipos_usuario', [
      new TableForeignKey({
        name: 'FK_casos_prueba_tipos_usuario_caso',
        columnNames: ['id_caso_prueba'],
        referencedTableName: 'casos_prueba',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
      new TableForeignKey({
        name: 'FK_casos_prueba_tipos_usuario_tipo',
        columnNames: ['id_tipo_usuario'],
        referencedTableName: 'tipos_usuario',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    ]);
    await queryRunner.createForeignKey(
      'casos_prueba',
      new TableForeignKey({
        name: 'FK_casos_prueba_requisito_software',
        columnNames: ['id_requisito_software'],
        referencedTableName: 'requisitos_software',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      }),
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropForeignKey('casos_prueba', 'FK_casos_prueba_requisito_software');
    await queryRunner.dropTable('casos_prueba_tipos_usuario');
    await queryRunner.dropTable('req_software_tipos_usuario');
    await queryRunner.dropTable('req_software_req_usuario');
    await queryRunner.dropTable('req_usuario_tipos_usuario');
    await queryRunner.dropTable('requisitos_software');
    await queryRunner.dropTable('requisitos_usuario');
    await queryRunner.dropTable('tipos_usuario');
    await queryRunner.dropTable('hitos');

    await queryRunner.dropColumn('casos_prueba', 'id_requisito_software');
    await queryRunner.dropColumn('casos_prueba', 'resultadoAceptable');
    await queryRunner.dropColumn('casos_prueba', 'resultadoOptimo');

    const casos = await queryRunner.getTable('casos_prueba');
    if (casos) {
      const unique = casos.uniques.find((item) => item.columnNames.includes('identificador'));
      if (unique) await queryRunner.dropUniqueConstraint('casos_prueba', unique);
      const proyectoFk = casos.foreignKeys.find((item) => item.columnNames.includes('id_proyecto'));
      if (proyectoFk) await queryRunner.dropForeignKey('casos_prueba', proyectoFk);
      await queryRunner.renameColumn('casos_prueba', 'identificador', 'codigo');
      await queryRunner.renameColumn('casos_prueba', 'id_proyecto', 'proyectoId');
      await queryRunner.createUniqueConstraint(
        'casos_prueba',
        new TableUnique({
          name: 'UQ_casos_prueba_proyecto_codigo',
          columnNames: ['proyectoId', 'codigo'],
        }),
      );
      await queryRunner.createForeignKey(
        'casos_prueba',
        new TableForeignKey({
          name: 'FK_casos_prueba_proyecto',
          columnNames: ['proyectoId'],
          referencedTableName: 'proyectos',
          referencedColumnNames: ['id'],
          onDelete: 'CASCADE',
        }),
      );
    }

    await queryRunner.dropColumn('modulos', 'costo');
    await queryRunner.dropColumn('modulos', 'prioridad');
    const modulos = await queryRunner.getTable('modulos');
    if (modulos) {
      const unique = modulos.uniques.find((item) => item.columnNames.includes('identificador'));
      if (unique) await queryRunner.dropUniqueConstraint('modulos', unique);
      const proyectoFk = modulos.foreignKeys.find((item) => item.columnNames.includes('id_proyecto'));
      if (proyectoFk) await queryRunner.dropForeignKey('modulos', proyectoFk);
      await queryRunner.renameColumn('modulos', 'identificador', 'codigo');
      await queryRunner.renameColumn('modulos', 'id_proyecto', 'proyectoId');
      await queryRunner.createUniqueConstraint(
        'modulos',
        new TableUnique({
          name: 'UQ_modulos_proyecto_codigo',
          columnNames: ['proyectoId', 'codigo'],
        }),
      );
      await queryRunner.createForeignKey(
        'modulos',
        new TableForeignKey({
          name: 'FK_modulos_proyecto',
          columnNames: ['proyectoId'],
          referencedTableName: 'proyectos',
          referencedColumnNames: ['id'],
          onDelete: 'CASCADE',
        }),
      );
    }
  }
}
