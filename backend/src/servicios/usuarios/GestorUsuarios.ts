import bcrypt from 'bcrypt';
import type { CrearUsuarioDTO } from '../../dtos/usuario.dto';
import { Usuario } from '../../data/entidades/Usuario';
import { AccesoUsuarios } from '../../data/repositorios/AccesoUsuarios';
import { ErrorNegocio } from '../../utilidades/ErrorNegocio';
import { esCorreo, esUuid, textoNoVacio } from '../../utilidades/validaciones';

const RONDAS_HASH = 10;
const LARGO_MINIMO_CLAVE = 8;

export class GestorUsuarios {
  constructor(private readonly acceso = new AccesoUsuarios()) {}

  async crearUsuario(dto: CrearUsuarioDTO): Promise<Usuario> {
    if (!textoNoVacio(dto?.nombre)) {
      throw new ErrorNegocio('El nombre es obligatorio');
    }
    if (!esCorreo(dto.correo)) {
      throw new ErrorNegocio('El correo no es válido');
    }
    if (typeof dto.contrasena !== 'string' || dto.contrasena.length < LARGO_MINIMO_CLAVE) {
      throw new ErrorNegocio(`La contraseña debe tener al menos ${LARGO_MINIMO_CLAVE} caracteres`);
    }

    const correo = dto.correo.trim().toLowerCase();
    if (await this.acceso.buscarPorCorreo(correo)) {
      throw new ErrorNegocio('Ya existe un usuario con ese correo', 409);
    }

    const usuario = new Usuario();
    usuario.nombre = dto.nombre.trim();
    usuario.correo = correo;
    usuario.contrasenaHash = await bcrypt.hash(dto.contrasena, RONDAS_HASH);
    usuario.esAdministrador = dto.esAdministrador === true;
    return this.acceso.guardar(usuario);
  }

  async autenticar(correo: unknown, contrasena: unknown): Promise<Usuario> {
    const mensaje = 'Correo o contraseña incorrectos';
    if (!esCorreo(correo) || typeof contrasena !== 'string') {
      throw new ErrorNegocio(mensaje, 401);
    }
    const usuario = await this.acceso.buscarPorCorreo(correo.trim().toLowerCase(), true);
    if (!usuario || !(await bcrypt.compare(contrasena, usuario.contrasenaHash))) {
      throw new ErrorNegocio(mensaje, 401);
    }
    return usuario;
  }

  async obtenerPorId(id: unknown): Promise<Usuario> {
    const usuario = esUuid(id) ? await this.acceso.buscarPorId(id) : null;
    if (!usuario) {
      throw new ErrorNegocio('Usuario no encontrado', 404);
    }
    return usuario;
  }

  listarUsuarios(): Promise<Usuario[]> {
    return this.acceso.listar();
  }

  contarUsuarios(): Promise<number> {
    return this.acceso.contar();
  }
}

