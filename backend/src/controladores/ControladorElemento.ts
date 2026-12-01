import type { Request, Response } from 'express';
import {
  aCasoPruebaDTO,
  aModuloDTO,
  aRequisitoDTO,
} from '../dtos/elemento.dto';
import type { SesionUsuario } from '../dtos/usuario.dto';
import { GestorElementos } from '../servicios/elementos/GestorElementos';

export class ControladorElemento {
  constructor(private readonly gestor = new GestorElementos()) {}

  private sesion(res: Response): SesionUsuario {
    return res.locals.sesion as SesionUsuario;
  }

  async listarElementos(req: Request, res: Response): Promise<void> {
    const datos = await this.gestor.listarElementos(String(req.params.id), this.sesion(res));
    res.json({
      proyecto: { id: datos.proyecto.id, nombre: datos.proyecto.nombre },
      puedeEditar: datos.puedeEditar,
      requisitos: datos.requisitos.map(aRequisitoDTO),
      modulos: datos.modulos.map(aModuloDTO),
      casosPrueba: datos.casosPrueba.map(aCasoPruebaDTO),
    });
  }

  // ----- Módulos -----

  async crearModulo(req: Request, res: Response): Promise<void> {
    const modulo = await this.gestor.crearModulo(String(req.params.id), this.sesion(res), req.body ?? {});
    res.status(201).json(aModuloDTO(modulo));
  }

  async actualizarModulo(req: Request, res: Response): Promise<void> {
    const modulo = await this.gestor.actualizarModulo(
      String(req.params.id),
      String(req.params.idElemento),
      this.sesion(res),
      req.body ?? {},
    );
    res.json(aModuloDTO(modulo));
  }

  async eliminarModulo(req: Request, res: Response): Promise<void> {
    await this.gestor.eliminarModulo(String(req.params.id), String(req.params.idElemento), this.sesion(res));
    res.status(204).end();
  }

  // ----- Requisitos -----

  async crearRequisito(req: Request, res: Response): Promise<void> {
    const requisito = await this.gestor.crearRequisito(String(req.params.id), this.sesion(res), req.body ?? {});
    res.status(201).json(aRequisitoDTO(requisito));
  }

  async actualizarRequisito(req: Request, res: Response): Promise<void> {
    const requisito = await this.gestor.actualizarRequisito(
      String(req.params.id),
      String(req.params.idElemento),
      this.sesion(res),
      req.body ?? {},
    );
    res.json(aRequisitoDTO(requisito));
  }

  async eliminarRequisito(req: Request, res: Response): Promise<void> {
    await this.gestor.eliminarRequisito(String(req.params.id), String(req.params.idElemento), this.sesion(res));
    res.status(204).end();
  }

  // ----- Casos de prueba -----

  async crearCasoPrueba(req: Request, res: Response): Promise<void> {
    const caso = await this.gestor.crearCasoPrueba(String(req.params.id), this.sesion(res), req.body ?? {});
    res.status(201).json(aCasoPruebaDTO(caso));
  }

  async actualizarCasoPrueba(req: Request, res: Response): Promise<void> {
    const caso = await this.gestor.actualizarCasoPrueba(
      String(req.params.id),
      String(req.params.idElemento),
      this.sesion(res),
      req.body ?? {},
    );
    res.json(aCasoPruebaDTO(caso));
  }

  async eliminarCasoPrueba(req: Request, res: Response): Promise<void> {
    await this.gestor.eliminarCasoPrueba(String(req.params.id), String(req.params.idElemento), this.sesion(res));
    res.status(204).end();
  }
}
