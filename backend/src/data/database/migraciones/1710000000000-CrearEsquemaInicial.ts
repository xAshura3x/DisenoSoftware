import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableUnique,
} from 'typeorm'

export class CrearEsquemaInicial1710000000000 implements MigrationInterface {
  name = 'CrearEsquemaInicial1710000000000'

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('CREATE EXTENSION IF NOT EXISTS "pgcrypto"')

    await queryRunner.createTable(
      new Table({
        name: 'usuarios',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            default: 'gen_random_uuid()',
          },
          { name: 'nombre', type: 'varchar' },
          { name: 'correo', type: 'varchar', isUnique: true },
          { name: 'contrasenaHash', type: 'varchar' },
          {
            name: 'esAdministrador',
            type: 'boolean',
            default: 'false',
          },
          {
            name: 'fechaCreacion',
            type: 'timestamp with time zone',
            default: 'now()',
          },
        ],
      }),
    )

    await queryRunner.createTable(
      new Table({
        name: 'roles',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            default: 'gen_random_uuid()',
          },
          { name: 'nombre', type: 'varchar', isUnique: true },
          { name: 'descripcion', type: 'text', isNullable: true },
        ],
      }),
    )

    await queryRunner.createTable(
      new Table({
        name: 'proyectos',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            default: 'gen_random_uuid()',
          },
          { name: 'nombre', type: 'varchar' },
          { name: 'descripcion', type: 'text', isNullable: true },
          {
            name: 'fechaCreacion',
            type: 'timestamp with time zone',
            default: 'now()',
          },
        ],
      }),
    )

    await queryRunner.createTable(
      new Table({
        name: 'participaciones',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            default: 'gen_random_uuid()',
          },
          {
            name: 'fechaIngreso',
            type: 'timestamp with time zone',
            default: 'now()',
          },
          {
            name: 'permiso',
            type: 'varchar',
            default: "'LECTURA'",
          },
          { name: 'proyectoId', type: 'uuid' },
          { name: 'usuarioId', type: 'uuid' },
        ],
        uniques: [
          new TableUnique({
            name: 'UQ_participacion_proyecto_usuario',
            columnNames: ['proyectoId', 'usuarioId'],
          }),
        ],
      }),
    )

    await queryRunner.createForeignKeys('participaciones', [
      new TableForeignKey({
        name: 'FK_participaciones_proyecto',
        columnNames: ['proyectoId'],
        referencedTableName: 'proyectos',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
      new TableForeignKey({
        name: 'FK_participaciones_usuario',
        columnNames: ['usuarioId'],
        referencedTableName: 'usuarios',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    ])

    await queryRunner.createTable(
      new Table({
        name: 'participacion_roles',
        columns: [
          { name: 'participacionesId', type: 'uuid', isPrimary: true },
          { name: 'rolesId', type: 'uuid', isPrimary: true },
        ],
      }),
    )

    await queryRunner.createForeignKeys('participacion_roles', [
      new TableForeignKey({
        name: 'FK_participacion_roles_participacion',
        columnNames: ['participacionesId'],
        referencedTableName: 'participaciones',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
      new TableForeignKey({
        name: 'FK_participacion_roles_rol',
        columnNames: ['rolesId'],
        referencedTableName: 'roles',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    ])
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('participacion_roles')
    await queryRunner.dropTable('participaciones')
    await queryRunner.dropTable('proyectos')
    await queryRunner.dropTable('roles')
    await queryRunner.dropTable('usuarios')
  }
}
