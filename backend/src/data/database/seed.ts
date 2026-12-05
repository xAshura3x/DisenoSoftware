import config from '../../config/env.config';
import 'reflect-metadata';
import { Rol, ROLES_PROYECTO } from '../entidades/Rol';
import { Curso } from '../entidades/Curso';
import { GestorUsuarios } from '../../servicios/usuarios/GestorUsuarios';
import { AccesoUsuarios } from '../repositorios/AccesoUsuarios';
import { ConexionBD } from './ConexionBD';

async function main(): Promise<void> {
  const bd = ConexionBD.getInstancia();
  try {
    await bd.iniciar();

    const repoCursos = bd.dataSource.getRepository(Curso);
    const cursosIniciales = [
      'Metodologías',
      'Requisitos',
      'Diseño',
      'Construcción',
      'Taller',
      'Arquitectura',
      'Pruebas',
    ];
    for (const nombre of cursosIniciales) {
      if (!(await repoCursos.findOneBy({ nombre, semestre: '3' }))) {
        await repoCursos.save(repoCursos.create({ nombre, semestre: '3' }));
        console.log(`Curso creado: ${nombre}`);
      }
    }

    const repoRoles = bd.dataSource.getRepository(Rol);
    for (const rol of ROLES_PROYECTO) {
      if (!(await repoRoles.findOneBy({ nombre: rol.nombre }))) {
        await repoRoles.save(repoRoles.create(rol));
        console.log(`Rol creado: ${rol.nombre}`);
      }
    }

    const correo = config.adminCorreo;
    const contrasena = config.adminContrasena;
    if (correo && contrasena) {
      const existente = await new AccesoUsuarios().buscarPorCorreo(correo.toLowerCase());
      if (!existente) {
        await new GestorUsuarios().crearUsuario({
          nombre: config.adminNombre ?? 'Administrador',
          correo,
          contrasena,
          esAdministrador: true,
        });
        console.log(`Administrador creado: ${correo}`);
      } else {
        console.log(`El administrador ${correo} ya existe.`);
      }
    } else {
      console.log('ADMIN_CORREO / ADMIN_CONTRASENA no definidos: no se creó administrador.');
    }
  } finally {
    await bd.cerrar();
  }
}

main().catch((error) => {
  console.error('Error en el seed:', error);
  process.exit(1);
});
