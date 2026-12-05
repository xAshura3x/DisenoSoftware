import type { Request, Response } from 'express';
import {
  aHitoDTO,
  aCasoPruebaDTO,
  aModuloDTO,
  aRequisitoDTO,
  aRequisitoUsuarioDTO,
  aTipoUsuarioDTO,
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
      permisos: datos.permisos,
      requisitos: datos.requisitos.map((requisito) =>
        aRequisitoDTO(requisito, datos.alarmasPorElemento.get(requisito.id) ?? []),
      ),
      requisitosUsuario: datos.requisitosUsuario.map(aRequisitoUsuarioDTO),
      modulos: datos.modulos.map(aModuloDTO),
      casosPrueba: datos.casosPrueba.map(aCasoPruebaDTO),
      hitos: datos.hitos.map(aHitoDTO),
      tiposUsuario: datos.tiposUsuario.map(aTipoUsuarioDTO),
    });
  }

  // ----- Hitos -----

  async crearHito(req: Request, res: Response): Promise<void> {
    const hito = await this.gestor.crearHito(String(req.params.id), this.sesion(res), req.body ?? {});
    res.status(201).json(aHitoDTO(hito));
  }

  async actualizarHito(req: Request, res: Response): Promise<void> {
    const hito = await this.gestor.actualizarHito(
      String(req.params.id),
      String(req.params.idElemento),
      this.sesion(res),
      req.body ?? {},
    );
    res.json(aHitoDTO(hito));
  }

  async eliminarHito(req: Request, res: Response): Promise<void> {
    await this.gestor.eliminarHito(
      String(req.params.id),
      String(req.params.idElemento),
      this.sesion(res),
    );
    res.status(204).end();
  }

  // ----- Tipos de usuario -----

  async crearTipoUsuario(req: Request, res: Response): Promise<void> {
    const tipoUsuario = await this.gestor.crearTipoUsuario(
      String(req.params.id),
      this.sesion(res),
      req.body ?? {},
    );
    res.status(201).json(aTipoUsuarioDTO(tipoUsuario));
  }

  async actualizarTipoUsuario(req: Request, res: Response): Promise<void> {
    const tipoUsuario = await this.gestor.actualizarTipoUsuario(
      String(req.params.id),
      String(req.params.idElemento),
      this.sesion(res),
      req.body ?? {},
    );
    res.json(aTipoUsuarioDTO(tipoUsuario));
  }

  async eliminarTipoUsuario(req: Request, res: Response): Promise<void> {
    await this.gestor.eliminarTipoUsuario(
      String(req.params.id),
      String(req.params.idElemento),
      this.sesion(res),
    );
    res.status(204).end();
  }

  // ----- Requisitos de usuario -----

  async crearRequisitoUsuario(req: Request, res: Response): Promise<void> {
    const requisito = await this.gestor.crearRequisitoUsuario(
      String(req.params.id),
      this.sesion(res),
      req.body ?? {},
    );
    res.status(201).json(aRequisitoUsuarioDTO(requisito));
  }

  async actualizarRequisitoUsuario(req: Request, res: Response): Promise<void> {
    const requisito = await this.gestor.actualizarRequisitoUsuario(
      String(req.params.id),
      String(req.params.idElemento),
      this.sesion(res),
      req.body ?? {},
    );
    res.json(aRequisitoUsuarioDTO(requisito));
  }

  async eliminarRequisitoUsuario(req: Request, res: Response): Promise<void> {
    await this.gestor.eliminarRequisitoUsuario(
      String(req.params.id),
      String(req.params.idElemento),
      this.sesion(res),
    );
    res.status(204).end();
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
    res
      .status(201)
      .json(aRequisitoDTO(requisito, this.gestor.obtenerAlarmas(requisito.id)));
  }

  async actualizarRequisito(req: Request, res: Response): Promise<void> {
    const requisito = await this.gestor.actualizarRequisito(
      String(req.params.id),
      String(req.params.idElemento),
      this.sesion(res),
      req.body ?? {},
    );
    res.json(aRequisitoDTO(requisito, this.gestor.obtenerAlarmas(requisito.id)));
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
