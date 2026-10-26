import type { Usuario } from '../data/entidades/Usuario';

export interface CrearUsuarioDTO {
  nombre: string;
  correo: string;
  contrasena: string;
  esAdministrador?: boolean;
}

export interface SesionUsuario {
  id: string;
  esAdministrador: boolean;
}

export interface UsuarioDTO {
  id: string;
  nombre: string;
  correo: string;
  esAdministrador: boolean;
}

export function aUsuarioDTO(u: Usuario): UsuarioDTO {
  return { id: u.id, nombre: u.nombre, correo: u.correo, esAdministrador: u.esAdministrador };
}
