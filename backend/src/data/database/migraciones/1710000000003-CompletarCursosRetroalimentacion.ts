import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableColumn,
  TableForeignKey,
  TableUnique,
} from 'typeorm';

export class CompletarCursosRetroalimentacion1710000000003 implements MigrationInterface {
  name = 'CompletarCursosRetroalimentacion1710000000003';

  async up(queryRunner: QueryRunner): Promise<void> {
    const requisitosAntiguos = await queryRunner.getTable('requisitos');
    const requisitosSoftware = await queryRunner.getTable('requisitos_software');
    if (requisitosSoftware) {
      await queryRunner.changeColumn(
        'requisitos_software',
        'id_hito',
        new TableColumn({ name: 'id_hito', type: 'uuid', isNullable: true }),
      );
      await queryRunner.createUniqueConstraint(
        'requisitos_software',
        new TableUnique({
          name: 'UQ_requisitos_software_proyecto_identificador',
          columnNames: ['id_proyecto', 'identificador'],
        }),
      );
    }

    if (requisitosAntiguos && requisitosSoftware) {
      const casos = await queryRunner.getTable('casos_prueba');
      const requisitoFk = casos?.foreignKeys.find((item) =>
        item.columnNames.includes('requisitoId'),
      );
      if (requisitoFk) await queryRunner.dropForeignKey('casos_prueba', requisitoFk);

      await queryRunner.query(
        `INSERT INTO requisitos_software
          (id, nombre, identificador, descripcion, id_proyecto, fuente, costo, estabilidad,
           prioridad, estado, tipo, id_hito, id_modulo)
         SELECT id, nombre, codigo, COALESCE(descripcion, ''), "proyectoId",
                'Migrado', 0, 'Sin definir', prioridad, estado, tipo, NULL, "moduloId"
         FROM requisitos
         ON CONFLICT (id) DO NOTHING`,
      );
      await queryRunner.query(
        `UPDATE casos_prueba AS caso
         SET id_requisito_software = caso."requisitoId"
         WHERE caso."requisitoId" IS NOT NULL`,
      );
      if (casos?.findColumnByName('requisitoId')) {
        await queryRunner.dropColumn('casos_prueba', 'requisitoId');
      }
      await queryRunner.dropTable('requisitos');
    }

    await queryRunner.createTable(
      new Table({
        name: 'cursos',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            default: 'gen_random_uuid()',
          },
          { name: 'nombre', type: 'varchar', length: '120' },
          { name: 'semestre', type: 'varchar', length: '20' },
        ],
      }),
    );
    await queryRunner.createTable(
      new Table({
        name: 'curso_usuarios',
        columns: [
          { name: 'id_curso', type: 'uuid', isPrimary: true },
          { name: 'id_usuario', type: 'uuid', isPrimary: true },
        ],
      }),
    );
    await queryRunner.createForeignKeys('curso_usuarios', [
      new TableForeignKey({
        name: 'FK_curso_usuarios_curso',
        columnNames: ['id_curso'],
        referencedTableName: 'cursos',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
      new TableForeignKey({
        name: 'FK_curso_usuarios_usuario',
        columnNames: ['id_usuario'],
        referencedTableName: 'usuarios',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    ]);

    await queryRunner.addColumn(
      'proyectos',
      new TableColumn({ name: 'id_curso', type: 'uuid', isNullable: true }),
    );
    await queryRunner.query(
      `INSERT INTO cursos (nombre, semestre)
       SELECT 'General', 'Sin definir'
       WHERE NOT EXISTS (
         SELECT 1 FROM cursos WHERE nombre = 'General' AND semestre = 'Sin definir'
       )`,
    );
    await queryRunner.query(
      `UPDATE proyectos
       SET id_curso = (
         SELECT id FROM cursos WHERE nombre = 'General' AND semestre = 'Sin definir' LIMIT 1
       )
       WHERE id_curso IS NULL`,
    );
    await queryRunner.changeColumn(
      'proyectos',
      'id_curso',
      new TableColumn({ name: 'id_curso', type: 'uuid', isNullable: false }),
    );
    await queryRunner.createForeignKey(
      'proyectos',
      new TableForeignKey({
        name: 'FK_proyectos_curso',
        columnNames: ['id_curso'],
        referencedTableName: 'cursos',
        referencedColumnNames: ['id'],
        onDelete: 'RESTRICT',
      }),
    );

    const hitos = await queryRunner.getTable('hitos');
    if (hitos && !hitos.findColumnByName('fecha_inicio')) {
      await queryRunner.addColumn(
        'hitos',
        new TableColumn({ name: 'fecha_inicio', type: 'date', isNullable: true }),
      );
      await queryRunner.addColumn(
        'hitos',
        new TableColumn({ name: 'fecha_fin', type: 'date', isNullable: true }),
      );
      await queryRunner.query(
        "UPDATE hitos SET fecha_inicio = CURRENT_DATE, fecha_fin = CURRENT_DATE",
      );
      await queryRunner.changeColumn(
        'hitos',
        'fecha_inicio',
        new TableColumn({ name: 'fecha_inicio', type: 'date', isNullable: false }),
      );
      await queryRunner.changeColumn(
        'hitos',
        'fecha_fin',
        new TableColumn({ name: 'fecha_fin', type: 'date', isNullable: false }),
      );
    }
    if (hitos && !hitos.findColumnByName('estado')) {
      await queryRunner.addColumn(
        'hitos',
        new TableColumn({
          name: 'estado',
          type: 'varchar',
          length: '50',
          default: "'Activo'",
        }),
      );
    }

    await queryRunner.createTable(
      new Table({
        name: 'retroalimentaciones',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            default: 'gen_random_uuid()',
          },
          { name: 'calificacion', type: 'int' },
          { name: 'comentario', type: 'text' },
          {
            name: 'fecha_creacion',
            type: 'timestamp with time zone',
            default: 'now()',
          },
          { name: 'id_usuario', type: 'uuid' },
        ],
      }),
    );
    await queryRunner.createForeignKey(
      'retroalimentaciones',
      new TableForeignKey({
        name: 'FK_retroalimentaciones_usuario',
        columnNames: ['id_usuario'],
        referencedTableName: 'usuarios',
        referencedColumnNames: ['id'],
        onDelete: 'CASCADE',
      }),
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('retroalimentaciones');

    const requisitosSoftware = await queryRunner.getTable('requisitos_software');
    if (requisitosSoftware) {
      await queryRunner.dropUniqueConstraint(
        'requisitos_software',
        'UQ_requisitos_software_proyecto_identificador',
      );
      await queryRunner.createTable(
        new Table({
          name: 'requisitos',
          columns: [
            {
              name: 'id',
              type: 'uuid',
              isPrimary: true,
              default: 'gen_random_uuid()',
            },
            { name: 'codigo', type: 'varchar' },
            { name: 'nombre', type: 'varchar' },
            { name: 'descripcion', type: 'text', isNullable: true },
            { name: 'tipo', type: 'varchar', default: "'FUNCIONAL'" },
            { name: 'prioridad', type: 'varchar', default: "'MEDIA'" },
            { name: 'estado', type: 'varchar', default: "'BORRADOR'" },
            {
              name: 'fechaCreacion',
              type: 'timestamp with time zone',
              default: 'now()',
            },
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
      );
      await queryRunner.query(
        `INSERT INTO requisitos
          (id, codigo, nombre, descripcion, tipo, prioridad, estado, "proyectoId", "moduloId")
         SELECT id, identificador, nombre, NULLIF(descripcion, ''), tipo, prioridad, estado,
                id_proyecto, id_modulo
         FROM requisitos_software
         ON CONFLICT (id) DO NOTHING`,
      );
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
      ]);
      await queryRunner.addColumn(
        'casos_prueba',
        new TableColumn({ name: 'requisitoId', type: 'uuid', isNullable: true }),
      );
      await queryRunner.query(
        `UPDATE casos_prueba
         SET "requisitoId" = id_requisito_software
         WHERE id_requisito_software IS NOT NULL`,
      );
      await queryRunner.createForeignKey(
        'casos_prueba',
        new TableForeignKey({
          name: 'FK_casos_prueba_requisito',
          columnNames: ['requisitoId'],
          referencedTableName: 'requisitos',
          referencedColumnNames: ['id'],
          onDelete: 'SET NULL',
        }),
      );
    }

    await queryRunner.dropForeignKey('proyectos', 'FK_proyectos_curso');
    await queryRunner.changeColumn(
      'proyectos',
      'id_curso',
      new TableColumn({ name: 'id_curso', type: 'uuid', isNullable: true }),
    );
    await queryRunner.dropColumn('proyectos', 'id_curso');
    await queryRunner.dropTable('curso_usuarios');
    await queryRunner.dropTable('cursos');

    const hitos = await queryRunner.getTable('hitos');
    if (hitos?.findColumnByName('estado')) await queryRunner.dropColumn('hitos', 'estado');
    if (hitos?.findColumnByName('fecha_inicio')) {
      await queryRunner.dropColumn('hitos', 'fecha_inicio');
      await queryRunner.dropColumn('hitos', 'fecha_fin');
    }

  }
}
