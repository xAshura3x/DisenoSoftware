import type { Request, Response } from 'express';
import { aCursoUsuarioDTO, aUsuarioDTO } from '../dtos/usuario.dto';
import { GestorUsuarios } from '../servicios/usuarios/GestorUsuarios';

export class ControladorUsuario {
  constructor(private readonly gestorUsuarios = new GestorUsuarios()) {}

  async crearUsuario(req: Request, res: Response): Promise<void> {
    const usuario = await this.gestorUsuarios.crearUsuario(req.body ?? {});
    res.status(201).json(aUsuarioDTO(usuario));
  }

  async listarUsuarios(_req: Request, res: Response): Promise<void> {
    const usuarios = await this.gestorUsuarios.listarUsuarios();
    res.json(usuarios.map(aUsuarioDTO));
  }

  async listarCursos(_req: Request, res: Response): Promise<void> {
    const cursos = await this.gestorUsuarios.listarCursosProyecto();
    res.json(cursos.map(aCursoUsuarioDTO));
  }

}
