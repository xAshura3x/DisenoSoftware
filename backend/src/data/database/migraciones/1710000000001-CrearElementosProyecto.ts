import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableUnique,
} from 'typeorm'

const idColumna = {
  name: 'id',
  type: 'uuid',
  isPrimary: true,
  default: 'gen_random_uuid()',
}

const fechaColumna = {
  name: 'fechaCreacion',
  type: 'timestamp with time zone',
  default: 'now()',
}

export class CrearElementosProyecto1710000000001 implements MigrationInterface {
  name = 'CrearElementosProyecto1710000000001'

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'modulos',
        columns: [
          idColumna,
          { name: 'codigo', type: 'varchar' },
          { name: 'nombre', type: 'varchar' },
          { name: 'descripcion', type: 'text', isNullable: true },
          fechaColumna,
          { name: 'proyectoId', type: 'uuid' },
        ],
        uniques: [
          new TableUnique({
            name: 'UQ_modulos_proyecto_codigo',
            columnNames: ['proyectoId', 'codigo'],
          }),
        ],
      }),
    )

    await queryRunner.createTable(
      new Table({
        name: 'requisitos',
        columns: [
          idColumna,
          { name: 'codigo', type: 'varchar' },
          { name: 'nombre', type: 'varchar' },
          { name: 'descripcion', type: 'text', isNullable: true },
          { name: 'tipo', type: 'varchar', default: "'FUNCIONAL'" },
          { name: 'prioridad', type: 'varchar', default: "'MEDIA'" },
          { name: 'estado', type: 'varchar', default: "'BORRADOR'" },
          fechaColumna,
          { name: 'proyectoId', type: 'uuid' },
          { name: 'moduloId', type: 'uuid', isNullable: true },
        ],
        uniques: [
          new TableUnique({
            name: 'UQ_requisitos_proyecto_codigo',
            columnNames: ['proyectoId', 'codigo'],
          }),
        ],
      }),
    )

    await queryRunner.createTable(
      new Table({
        name: 'casos_prueba',
        columns: [
          idColumna,
          { name: 'codigo', type: 'varchar' },
          { name: 'nombre', type: 'varchar' },
          { name: 'descripcion', type: 'text', isNullable: true },
          { name: 'resultadoEsperado', type: 'text', isNullable: true },
          { name: 'estado', type: 'varchar', default: "'PENDIENTE'" },
          fechaColumna,
          { name: 'proyectoId', type: 'uuid' },
          { name: 'requisitoId', type: 'uuid', isNullable: true },
        ],
        uniques: [
          new TableUnique({
            name: 'UQ_casos_prueba_proyecto_codigo',
            columnNames: ['proyectoId', 'codigo'],
          }),
        ],
      }),
    )

    await queryRunner.createForeignKeys('modulos', [
      new TableForeignKey({
        name: 'FK_modulos_proyecto',
        columnNames: ['proyectoId'],
        referencedTableName: 'proyectos',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    ])

    await queryRunner.createForeignKeys('requisitos', [
      new TableForeignKey({
        name: 'FK_requisitos_proyecto',
        columnNames: ['proyectoId'],
        referencedTableName: 'proyectos',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
      new TableForeignKey({
        name: 'FK_requisitos_modulo',
        columnNames: ['moduloId'],
        referencedTableName: 'modulos',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      }),
    ])

    await queryRunner.createForeignKeys('casos_prueba', [
      new TableForeignKey({
        name: 'FK_casos_prueba_proyecto',
        columnNames: ['proyectoId'],
        referencedTableName: 'proyectos',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
      new TableForeignKey({
        name: 'FK_casos_prueba_requisito',
        columnNames: ['requisitoId'],
        referencedTableName: 'requisitos',
        referencedColumnNames: ['id'],
        onDelete: 'SET NULL',
      }),
    ])
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('casos_prueba')
    await queryRunner.dropTable('requisitos')
    await queryRunner.dropTable('modulos')
  }
}
