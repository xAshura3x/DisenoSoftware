import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { ErrorNegocio } from '../utilidades/ErrorNegocio';

export const asincrono =
  (fn: (req: Request, res: Response) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    fn(req, res).catch(next);
  };

export function rutaNoEncontrada(_req: Request, res: Response): void {
  res.status(404).json({ error: 'Ruta no encontrada' });
}

export function manejarErrores(
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (error instanceof ErrorNegocio) {
    res.status(error.estado).json({ error: error.message });
    return;
  }
  if (error instanceof SyntaxError && 'body' in error) {
    res.status(400).json({ error: 'El cuerpo de la petición no es un JSON válido' });
    return;
  }
  console.error(error);
  res.status(500).json({ error: 'Error interno del servidor' });
}
