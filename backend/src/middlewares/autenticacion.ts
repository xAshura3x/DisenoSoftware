import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import type { SesionUsuario } from '../dtos/usuario.dto';
import type { Usuario } from '../data/entidades/Usuario';
import { ErrorNegocio } from '../utilidades/ErrorNegocio';
import { nombreCookieSesion } from '../config/cookies';

function obtenerSecreto(): string {
  const secreto = process.env.JWT_SECRET;
  if (!secreto) {
    throw new Error('Falta JWT_SECRET en el archivo .env');
  }
  return secreto;
}

export function firmarToken(usuario: Usuario): string {
  return jwt.sign({ sub: usuario.id, esAdministrador: usuario.esAdministrador }, obtenerSecreto(), {
    expiresIn: (process.env.JWT_EXPIRA ?? '8h') as jwt.SignOptions['expiresIn'],
  });
}

export function autenticar(req: Request, res: Response, next: NextFunction): void {
  const token = req.cookies?.[nombreCookieSesion] ?? obtenerTokenDeCabecera(req);
  if (!token) {
    return next(new ErrorNegocio('Debes iniciar sesión', 401));
  }
  try {
    const datos = jwt.verify(token, obtenerSecreto()) as jwt.JwtPayload;
    if (typeof datos.sub !== 'string') {
      return next(new ErrorNegocio('La sesión no es válida o expiró', 401));
    }
    const sesion: SesionUsuario = {
      id: datos.sub,
      esAdministrador: datos.esAdministrador === true,
    };
    res.locals.sesion = sesion;
    next();
  } catch {
    next(new ErrorNegocio('La sesión no es válida o expiró', 401));
  }
}

function obtenerTokenDeCabecera(req: Request): string | undefined {
  const cabecera = req.headers.authorization ?? '';
  const [tipo, token] = cabecera.split(' ');
  return tipo === 'Bearer' && token ? token : undefined;
}

export function requiereAdministrador(_req: Request, res: Response, next: NextFunction): void {
  const sesion = res.locals.sesion as SesionUsuario | undefined;
  if (!sesion?.esAdministrador) {
    return next(new ErrorNegocio('Solo un administrador puede realizar esta acción', 403));
  }
  next();
}
