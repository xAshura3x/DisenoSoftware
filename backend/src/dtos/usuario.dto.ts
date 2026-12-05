import type { Usuario } from '../data/entidades/Usuario';

export interface CursoUsuarioDTO {
  id: string;
  nombre: string;
  semestre: string;
}

export interface CrearUsuarioDTO {
  nombre: string;
  correo: string;
  contrasena: string;
  esAdministrador?: boolean;
  idsCursos?: string[];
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

export function aCursoUsuarioDTO(curso: { id: string; nombre: string; semestre: string }): CursoUsuarioDTO {
  return { id: curso.id, nombre: curso.nombre, semestre: curso.semestre };
}

export function aUsuarioDTO(u: Usuario): UsuarioDTO {
  return { id: u.id, nombre: u.nombre, correo: u.correo, esAdministrador: u.esAdministrador };
}
