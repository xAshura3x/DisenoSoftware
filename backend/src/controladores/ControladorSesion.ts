import type { Request, Response } from 'express'
import { aUsuarioDTO } from '../dtos/usuario.dto'
import { firmarToken } from '../middlewares/autenticacion'
import { GestorUsuarios } from '../servicios/usuarios/GestorUsuarios'
import {
  nombreCookieSesion,
  opcionesCookieSesion,
} from '../config/cookies'

export class ControladorSesion {
  constructor(private readonly gestorUsuarios = new GestorUsuarios()) {}

  async iniciarSesion(req: Request, res: Response): Promise<void> {
    const { correo, contrasena } = req.body ?? {}
    const usuario = await this.gestorUsuarios.autenticar(correo, contrasena)
    const token = firmarToken(usuario)

    res.cookie(nombreCookieSesion, token, opcionesCookieSesion)
    res.json({ usuario: aUsuarioDTO(usuario) })
  }

  async obtenerSesion(_req: Request, res: Response): Promise<void> {
    const sesion = res.locals.sesion as { id: string }
    const usuario = await this.gestorUsuarios.obtenerPorId(sesion.id)
    res.json({ usuario: aUsuarioDTO(usuario) })
  }

  async cerrarSesion(_req: Request, res: Response): Promise<void> {
    res.clearCookie(nombreCookieSesion, opcionesCookieSesion)
    res.status(204).end()
  }
}