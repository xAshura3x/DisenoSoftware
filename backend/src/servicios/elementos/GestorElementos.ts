import type {
  CasoPruebaEntradaDTO,
  HitoEntradaDTO,
  ModuloEntradaDTO,
  RequisitoEntradaDTO,
  RequisitoUsuarioEntradaDTO,
  TipoUsuarioEntradaDTO,
} from '../../dtos/elemento.dto';
import type { SesionUsuario } from '../../dtos/usuario.dto';
import { CasoPrueba, ESTADOS_CASO_PRUEBA } from '../../data/entidades/CasoPrueba';
import { ElementoProyecto } from '../../data/entidades/ElementoProyecto';
import { Hito } from '../../data/entidades/Hito';
import { Modulo } from '../../data/entidades/Modulo';
import type { Proyecto } from '../../data/entidades/Proyecto';
import { ROL_JEFE_PROYECTO } from '../../data/entidades/Rol';
import {
  ESTADOS_REQUISITO_SOFTWARE,
  PRIORIDADES_REQUISITO_SOFTWARE,
  RequisitoSoftware,
  TIPOS_REQUISITO_SOFTWARE,
} from '../../data/entidades/RequisitoSoftware';
import { RequisitoUsuario } from '../../data/entidades/RequisitoUsuario';
import { TipoUsuario } from '../../data/entidades/TipoUsuario';
import { AccesoElementos, type TipoElemento } from '../../data/repositorios/AccesoElementos';
import { AccesoParticipaciones } from '../../data/repositorios/AccesoParticipaciones';
import { AccesoProyectos } from '../../data/repositorios/AccesoProyectos';
import { GestorAlarmas } from '../alarmas/GestorAlarmas';
import type { Alarma } from '../alarmas/Alarma';
import { ErrorNegocio } from '../../utilidades/ErrorNegocio';
import { esUuid, textoNoVacio } from '../../utilidades/validaciones';

export interface ElementosProyecto {
  proyecto: Proyecto;
  puedeEditar: boolean;
  permisos: PermisosElementos;
  requisitos: RequisitoSoftware[];
  requisitosUsuario: RequisitoUsuario[];
  alarmasPorElemento: Map<string, Alarma[]>;
  modulos: Modulo[];
  casosPrueba: CasoPrueba[];
  hitos: Hito[];
  tiposUsuario: TipoUsuario[];
}

export type TipoElementoRuta =
  | 'requisitos'
  | 'requisitos-usuario'
  | 'modulos'
  | 'casos-prueba'
  | 'hitos'
  | 'tipos-usuario';

export interface PermisoElemento {
  crear: boolean;
  editar: boolean;
  eliminar: boolean;
  camposEditables: string[] | null;
}

export type PermisosElementos = Record<TipoElementoRuta, PermisoElemento>;

const TIPOS_ELEMENTO_RUTA: TipoElementoRuta[] = [
  'requisitos',
  'requisitos-usuario',
  'modulos',
  'casos-prueba',
  'hitos',
  'tipos-usuario',
];

function permisosVacios(): PermisosElementos {
  return {
    requisitos: { crear: false, editar: false, eliminar: false, camposEditables: [] },
    'requisitos-usuario': { crear: false, editar: false, eliminar: false, camposEditables: [] },
    modulos: { crear: false, editar: false, eliminar: false, camposEditables: [] },
    'casos-prueba': { crear: false, editar: false, eliminar: false, camposEditables: [] },
    hitos: { crear: false, editar: false, eliminar: false, camposEditables: [] },
    'tipos-usuario': { crear: false, editar: false, eliminar: false, camposEditables: [] },
  };
}

function permisosPorRol(nombresRoles: string[], esAdministrador: boolean): PermisosElementos {
  const permisos = permisosVacios();
  const accesoCompleto = esAdministrador || nombresRoles.includes(ROL_JEFE_PROYECTO);
  if (accesoCompleto) {
    for (const tipo of TIPOS_ELEMENTO_RUTA) {
      permisos[tipo] = { crear: true, editar: true, eliminar: true, camposEditables: null };
    }
    return permisos;
  }

  const habilitar = (
    tipo: TipoElementoRuta,
    acciones: { crear?: boolean; editar?: boolean; eliminar?: boolean },
    camposEditables: string[] | null = null,
  ) => {
    const permiso = permisos[tipo];
    permiso.crear ||= acciones.crear === true;
    permiso.eliminar ||= acciones.eliminar === true;
    if (acciones.editar) {
      permiso.editar = true;
      permiso.camposEditables =
        permiso.camposEditables === null || camposEditables === null
          ? null
          : [...new Set([...permiso.camposEditables, ...camposEditables])];
    }
  };

  if (nombresRoles.includes('Analista')) {
    habilitar('requisitos', { crear: true, editar: true });
    habilitar('requisitos-usuario', { crear: true, editar: true });
    habilitar('tipos-usuario', { crear: true, editar: true });
  }
  if (nombresRoles.includes('Diseñador')) {
    habilitar('modulos', { crear: true, editar: true });
    habilitar('requisitos', { editar: true }, ['idModulo']);
  }
  if (nombresRoles.includes('Implementador')) {
    habilitar('requisitos', { editar: true }, ['estado']);
  }
  if (nombresRoles.includes('Tester')) {
    habilitar('casos-prueba', { crear: true, editar: true });
  }
  return permisos;
}

/**
 * Administra los elementos del proyecto respetando el permiso de edición y las funciones de cada rol.
 */
export class GestorElementos {
  constructor(
    private readonly accesoProyectos = new AccesoProyectos(),
    private readonly accesoParticipaciones = new AccesoParticipaciones(),
    private readonly accesoElementos = new AccesoElementos(),
    private readonly gestorAlarmas = GestorAlarmas.getInstancia(),
  ) {}

  fabricarElemento(tipo: 'TipoUsuario', datos: Record<string, unknown>): TipoUsuario;
  fabricarElemento(tipo: 'Hito', datos: Record<string, unknown>): Hito;
  fabricarElemento(tipo: 'RequisitoSoftware', datos: Record<string, unknown>): RequisitoSoftware;
  fabricarElemento(tipo: 'Modulo', datos: Record<string, unknown>): Modulo;
  fabricarElemento(tipo: 'RequisitoUsuario', datos: Record<string, unknown>): RequisitoUsuario;
  fabricarElemento(tipo: 'CasoPrueba', datos: Record<string, unknown>): CasoPrueba;
  fabricarElemento(tipo: TipoElemento, datos: Record<string, unknown>): ElementoProyecto;
  fabricarElemento(tipo: TipoElemento, datos: Record<string, unknown>): ElementoProyecto {
    let elemento: ElementoProyecto;
    switch (tipo) {
      case 'TipoUsuario':
        elemento = new TipoUsuario();
        break;
      case 'Hito':
        elemento = new Hito();
        break;
      case 'RequisitoSoftware':
        elemento = new RequisitoSoftware();
        break;
      case 'Modulo':
        elemento = new Modulo();
        break;
      case 'RequisitoUsuario':
        elemento = new RequisitoUsuario();
        break;
      case 'CasoPrueba':
        elemento = new CasoPrueba();
        break;
      default:
        throw new Error(`Tipo de elemento no soportado: ${tipo}`);
    }
    Object.assign(elemento, datos);
    elemento.suscribir(this.gestorAlarmas);
    return elemento;
  }

  gestionarCreacion(
    tipo: TipoElemento,
    datos: Record<string, unknown>,
  ): Promise<ElementoProyecto> {
    return this.guardarYNotificar(this.fabricarElemento(tipo, datos));
  }

  obtenerAlarmas(idElemento: string): Alarma[] {
    return this.gestorAlarmas.obtenerAlarmasPorElemento(idElemento);
  }

  private async guardarYNotificar<T extends ElementoProyecto>(elemento: T): Promise<T> {
    elemento.suscribir(this.gestorAlarmas);
    await this.accesoElementos.guardarElemento(elemento);
    await elemento.notificar();
    return elemento;
  }

  // ---------- Consulta ----------

  async listarElementos(idProyecto: string, sesion: SesionUsuario): Promise<ElementosProyecto> {
    const { proyecto, permisos } = await this.verificarAcceso(idProyecto, sesion);
    const puedeEditar = Object.values(permisos).some((permiso) => permiso.editar);
    const [requisitos, requisitosUsuario, modulos, casosPrueba, hitos, tiposUsuario] = await Promise.all([
      this.accesoElementos.listarRequisitosSoftwarePorProyecto(proyecto.id),
      this.accesoElementos.listarRequisitosUsuarioPorProyecto(proyecto.id),
      this.accesoElementos.listarModulosPorProyecto(proyecto.id),
      this.accesoElementos.listarCasosPruebaPorProyecto(proyecto.id),
      this.accesoElementos.listarHitosPorProyecto(proyecto.id),
      this.accesoElementos.listarTiposUsuarioPorProyecto(proyecto.id),
    ]);
    const alarmas = await Promise.all(
      requisitos.map(async (requisito) => [
        requisito.id,
        await this.gestorAlarmas.evaluarInconsistencias(requisito),
      ] as const),
    );
    return {
      proyecto,
      puedeEditar,
      permisos,
      requisitos,
      requisitosUsuario,
      alarmasPorElemento: new Map(alarmas),
      modulos,
      casosPrueba,
      hitos,
      tiposUsuario,
    };
  }

  // ---------- Hitos ----------

  async crearHito(idProyecto: string, sesion: SesionUsuario, dto: HitoEntradaDTO) {
    const { proyecto } = await this.verificarAcceso(idProyecto, sesion, 'hitos', 'crear');
    const fechas = this.fechasHito(dto.fechaInicio, dto.fechaFin);
    const hito = this.fabricarElemento('Hito', {
      proyecto,
      identificador: this.siguienteCodigo(
        'HIT',
        (await this.accesoElementos.listarHitosPorProyecto(proyecto.id)).map((item) => item.identificador),
      ),
      nombre: this.nombreObligatorio(dto?.nombre, 'El nombre del hito es obligatorio'),
      descripcion: this.textoOpcional(dto?.descripcion) ?? '',
      ...fechas,
      estado: this.textoOpcional(dto?.estado) ?? 'Activo',
    });
    return this.guardarYNotificar(hito);
  }

  async actualizarHito(
    idProyecto: string,
    idHito: string,
    sesion: SesionUsuario,
    dto: HitoEntradaDTO,
  ) {
    const { proyecto } = await this.verificarAcceso(
      idProyecto,
      sesion,
      'hitos',
      'editar',
      Object.keys(dto ?? {}),
    );
    const hito = await this.obtenerHito(idHito, proyecto.id);
    if (dto?.nombre !== undefined) {
      hito.nombre = this.nombreObligatorio(dto.nombre, 'El nombre del hito es obligatorio');
    }
    if (dto?.descripcion !== undefined) hito.descripcion = this.textoOpcional(dto.descripcion) ?? '';
    if (dto?.fechaInicio !== undefined || dto?.fechaFin !== undefined) {
      const fechas = this.fechasHito(
        dto.fechaInicio ?? this.fechaISO(hito.fechaInicio),
        dto.fechaFin ?? this.fechaISO(hito.fechaFin),
      );
      hito.fechaInicio = fechas.fechaInicio;
      hito.fechaFin = fechas.fechaFin;
    }
    if (dto?.estado !== undefined) {
      hito.estado = this.nombreObligatorio(dto.estado, 'El estado del hito es obligatorio');
    }
    return this.guardarYNotificar(hito);
  }

  async eliminarHito(idProyecto: string, idHito: string, sesion: SesionUsuario) {
    const { proyecto } = await this.verificarAcceso(idProyecto, sesion, 'hitos', 'eliminar');
    await this.accesoElementos.eliminarElemento(await this.obtenerHito(idHito, proyecto.id));
  }

  // ---------- Tipos de usuario ----------

  async crearTipoUsuario(idProyecto: string, sesion: SesionUsuario, dto: TipoUsuarioEntradaDTO) {
    const { proyecto } = await this.verificarAcceso(idProyecto, sesion, 'tipos-usuario', 'crear');
    const tipoUsuario = this.fabricarElemento('TipoUsuario', {
      proyecto,
      identificador: this.siguienteCodigo(
        'TU',
        (await this.accesoElementos.listarTiposUsuarioPorProyecto(proyecto.id)).map(
          (item) => item.identificador,
        ),
      ),
      nombre: this.nombreObligatorio(dto?.nombre, 'El nombre del tipo de usuario es obligatorio'),
      descripcion: this.textoOpcional(dto?.descripcion) ?? '',
      cantidad: this.cantidadValida(dto?.cantidad ?? 0),
      muestraUsuarios: this.textoOpcional(dto?.muestraUsuarios) ?? '',
    });
    return this.guardarYNotificar(tipoUsuario);
  }

  async actualizarTipoUsuario(
    idProyecto: string,
    idTipoUsuario: string,
    sesion: SesionUsuario,
    dto: TipoUsuarioEntradaDTO,
  ) {
    const { proyecto } = await this.verificarAcceso(
      idProyecto,
      sesion,
      'tipos-usuario',
      'editar',
      Object.keys(dto ?? {}),
    );
    const tipoUsuario = await this.obtenerTipoUsuario(idTipoUsuario, proyecto.id);
    if (dto?.nombre !== undefined) {
      tipoUsuario.nombre = this.nombreObligatorio(dto.nombre, 'El nombre del tipo de usuario es obligatorio');
    }
    if (dto?.descripcion !== undefined) {
      tipoUsuario.descripcion = this.textoOpcional(dto.descripcion) ?? '';
    }
    if (dto?.cantidad !== undefined) tipoUsuario.cantidad = this.cantidadValida(dto.cantidad);
    if (dto?.muestraUsuarios !== undefined) {
      tipoUsuario.muestraUsuarios = this.textoOpcional(dto.muestraUsuarios) ?? '';
    }
    return this.guardarYNotificar(tipoUsuario);
  }

  async eliminarTipoUsuario(idProyecto: string, idTipoUsuario: string, sesion: SesionUsuario) {
    const { proyecto } = await this.verificarAcceso(idProyecto, sesion, 'tipos-usuario', 'eliminar');
    await this.accesoElementos.eliminarElemento(
      await this.obtenerTipoUsuario(idTipoUsuario, proyecto.id),
    );
  }

  // ---------- Requisitos de usuario ----------

  async crearRequisitoUsuario(
    idProyecto: string,
    sesion: SesionUsuario,
    dto: RequisitoUsuarioEntradaDTO,
  ) {
    const { proyecto } = await this.verificarAcceso(idProyecto, sesion, 'requisitos-usuario', 'crear');
    const requisito = this.fabricarElemento('RequisitoUsuario', {
      proyecto,
      identificador: this.siguienteCodigo(
        'RU',
        (await this.accesoElementos.listarRequisitosUsuarioPorProyecto(proyecto.id)).map(
          (item) => item.identificador,
        ),
      ),
      nombre: this.nombreObligatorio(dto?.nombre, 'El nombre del requisito de usuario es obligatorio'),
      descripcion: this.textoOpcional(dto?.descripcion) ?? '',
      fuente: this.textoOpcional(dto?.fuente) ?? 'Manual',
      costo: dto?.costo === undefined ? 0 : this.costoValido(dto.costo),
      estabilidad: this.textoOpcional(dto?.estabilidad) ?? 'Sin definir',
      tipo: this.textoOpcional(dto?.tipo) ?? 'FUNCIONAL',
      prioridad: this.textoOpcional(dto?.prioridad) ?? 'MEDIA',
      estado: this.textoOpcional(dto?.estado) ?? 'BORRADOR',
      hito: await this.resolverHito(dto?.idHito, proyecto.id),
      tiposUsuario: await this.resolverTiposUsuario(dto?.idTiposUsuario, proyecto.id),
    });
    return this.guardarYNotificar(requisito);
  }

  async actualizarRequisitoUsuario(
    idProyecto: string,
    idRequisito: string,
    sesion: SesionUsuario,
    dto: RequisitoUsuarioEntradaDTO,
  ) {
    const { proyecto } = await this.verificarAcceso(
      idProyecto,
      sesion,
      'requisitos-usuario',
      'editar',
      Object.keys(dto ?? {}),
    );
    const requisito = await this.obtenerRequisitoUsuario(idRequisito, proyecto.id);
    if (dto?.nombre !== undefined) {
      requisito.nombre = this.nombreObligatorio(
        dto.nombre,
        'El nombre del requisito de usuario es obligatorio',
      );
    }
    if (dto?.descripcion !== undefined) requisito.descripcion = this.textoOpcional(dto.descripcion) ?? '';
    if (dto?.fuente !== undefined) requisito.fuente = this.nombreObligatorio(dto.fuente, 'La fuente es obligatoria');
    if (dto?.costo !== undefined) requisito.costo = this.costoValido(dto.costo);
    if (dto?.estabilidad !== undefined) {
      requisito.estabilidad = this.nombreObligatorio(dto.estabilidad, 'La estabilidad es obligatoria');
    }
    if (dto?.tipo !== undefined) requisito.tipo = this.nombreObligatorio(dto.tipo, 'El tipo es obligatorio');
    if (dto?.prioridad !== undefined) {
      requisito.prioridad = this.nombreObligatorio(dto.prioridad, 'La prioridad es obligatoria');
    }
    if (dto?.estado !== undefined) requisito.estado = this.nombreObligatorio(dto.estado, 'El estado es obligatorio');
    if (dto?.idHito !== undefined) requisito.hito = await this.resolverHito(dto.idHito, proyecto.id);
    if (dto?.idTiposUsuario !== undefined) {
      requisito.tiposUsuario = await this.resolverTiposUsuario(dto.idTiposUsuario, proyecto.id);
    }
    await this.guardarYNotificar(requisito);
    return this.obtenerRequisitoUsuario(requisito.id, proyecto.id);
  }

  async eliminarRequisitoUsuario(
    idProyecto: string,
    idRequisito: string,
    sesion: SesionUsuario,
  ) {
    const { proyecto } = await this.verificarAcceso(idProyecto, sesion, 'requisitos-usuario', 'eliminar');
    await this.accesoElementos.eliminarElemento(
      await this.obtenerRequisitoUsuario(idRequisito, proyecto.id),
    );
  }

  // ---------- Módulos ----------

  async crearModulo(idProyecto: string, sesion: SesionUsuario, dto: ModuloEntradaDTO) {
    const { proyecto } = await this.verificarAcceso(idProyecto, sesion, 'modulos', 'crear');
    const nombre = this.nombreObligatorio(dto?.nombre, 'El nombre del módulo es obligatorio');

    const modulo = this.fabricarElemento('Modulo', {
      proyecto,
      identificador: this.siguienteCodigo(
        'MOD',
        (await this.accesoElementos.listarModulosPorProyecto(proyecto.id)).map((m) => m.identificador),
      ),
      nombre,
      descripcion: this.textoOpcional(dto.descripcion) ?? '',
      costo: 0,
      prioridad: 'MEDIA',
    });
    return this.guardarYNotificar(modulo);
  }

  async actualizarModulo(
    idProyecto: string,
    idModulo: string,
    sesion: SesionUsuario,
    dto: ModuloEntradaDTO,
  ) {
    const { proyecto } = await this.verificarAcceso(
      idProyecto,
      sesion,
      'modulos',
      'editar',
      Object.keys(dto ?? {}),
    );
    const modulo = await this.obtenerModulo(idModulo, proyecto.id);

    if (dto?.nombre !== undefined) {
      modulo.nombre = this.nombreObligatorio(dto.nombre, 'El nombre del módulo es obligatorio');
    }
    if (dto?.descripcion !== undefined) {
      modulo.descripcion = this.textoOpcional(dto.descripcion) ?? '';
    }
    return this.guardarYNotificar(modulo);
  }

  async eliminarModulo(idProyecto: string, idModulo: string, sesion: SesionUsuario) {
    const { proyecto } = await this.verificarAcceso(idProyecto, sesion, 'modulos', 'eliminar');
    await this.accesoElementos.eliminarElemento(await this.obtenerModulo(idModulo, proyecto.id));
  }

  // ---------- Requisitos ----------

  async crearRequisito(idProyecto: string, sesion: SesionUsuario, dto: RequisitoEntradaDTO) {
    const { proyecto } = await this.verificarAcceso(idProyecto, sesion, 'requisitos', 'crear');
    const nombre = this.nombreObligatorio(dto?.nombre, 'El nombre del requisito es obligatorio');

    const requisito = this.fabricarElemento('RequisitoSoftware', {
      proyecto,
      identificador: this.siguienteCodigo(
        'REQ',
        (await this.accesoElementos.listarRequisitosSoftwarePorProyecto(proyecto.id)).map((r) => r.identificador),
      ),
      nombre,
      descripcion: this.textoOpcional(dto.descripcion) ?? '',
      fuente: this.textoOpcional(dto.fuente) ?? 'Manual',
      costo: dto.costo === undefined ? 0 : this.costoValido(dto.costo),
      estabilidad: this.textoOpcional(dto.estabilidad) ?? 'Sin definir',
      tipo: this.valorPermitido(
        dto.tipo,
        TIPOS_REQUISITO_SOFTWARE,
        'FUNCIONAL',
        'tipo',
      ),
      prioridad: this.valorPermitido(
        dto.prioridad,
        PRIORIDADES_REQUISITO_SOFTWARE,
        'MEDIA',
        'prioridad',
      ),
      estado: this.valorPermitido(
        dto.estado,
        ESTADOS_REQUISITO_SOFTWARE,
        'BORRADOR',
        'estado',
      ),
      hito: await this.resolverHito(dto.idHito, proyecto.id),
      modulo: await this.resolverModulo(dto.idModulo, proyecto.id),
    });

    const guardado = await this.guardarYNotificar(requisito);
    return this.obtenerRequisito(guardado.id, proyecto.id);
  }

  async actualizarRequisito(
    idProyecto: string,
    idRequisito: string,
    sesion: SesionUsuario,
    dto: RequisitoEntradaDTO,
  ) {
    const { proyecto } = await this.verificarAcceso(
      idProyecto,
      sesion,
      'requisitos',
      'editar',
      Object.keys(dto ?? {}),
    );
    const requisito = await this.obtenerRequisito(idRequisito, proyecto.id);

    if (dto?.nombre !== undefined) {
      requisito.nombre = this.nombreObligatorio(
        dto.nombre,
        'El nombre del requisito es obligatorio',
      );
    }
    if (dto?.descripcion !== undefined) {
      requisito.descripcion = this.textoOpcional(dto.descripcion) ?? '';
    }
    if (dto?.tipo !== undefined) {
      requisito.tipo = this.valorPermitido(
        dto.tipo,
        TIPOS_REQUISITO_SOFTWARE,
        'FUNCIONAL',
        'tipo',
      );
    }
    if (dto?.prioridad !== undefined) {
      requisito.prioridad = this.valorPermitido(
        dto.prioridad,
        PRIORIDADES_REQUISITO_SOFTWARE,
        'MEDIA',
        'prioridad',
      );
    }
    if (dto?.estado !== undefined) {
      requisito.estado = this.valorPermitido(
        dto.estado,
        ESTADOS_REQUISITO_SOFTWARE,
        'BORRADOR',
        'estado',
      );
    }
    if (dto?.fuente !== undefined) {
      requisito.fuente = this.nombreObligatorio(dto.fuente, 'La fuente del requisito es obligatoria');
    }
    if (dto?.costo !== undefined) {
      requisito.costo = this.costoValido(dto.costo);
    }
    if (dto?.estabilidad !== undefined) {
      requisito.estabilidad = this.nombreObligatorio(
        dto.estabilidad,
        'La estabilidad del requisito es obligatoria',
      );
    }
    if (dto?.idHito !== undefined) {
      requisito.hito = await this.resolverHito(dto.idHito, proyecto.id);
    }
    if (dto?.idModulo !== undefined) {
      requisito.modulo = await this.resolverModulo(dto.idModulo, proyecto.id);
    }

    await this.guardarYNotificar(requisito);
    return this.obtenerRequisito(requisito.id, proyecto.id);
  }

  async eliminarRequisito(idProyecto: string, idRequisito: string, sesion: SesionUsuario) {
    const { proyecto } = await this.verificarAcceso(idProyecto, sesion, 'requisitos', 'eliminar');
    const requisito = await this.obtenerRequisito(idRequisito, proyecto.id);
    await this.accesoElementos.eliminarElemento(requisito);
    this.gestorAlarmas.eliminarElemento(requisito.id);
  }

  // ---------- Casos de prueba ----------

  async crearCasoPrueba(idProyecto: string, sesion: SesionUsuario, dto: CasoPruebaEntradaDTO) {
    const { proyecto } = await this.verificarAcceso(idProyecto, sesion, 'casos-prueba', 'crear');
    const nombre = this.nombreObligatorio(
      dto?.nombre,
      'El nombre del caso de prueba es obligatorio',
    );

    const caso = this.fabricarElemento('CasoPrueba', {
      proyecto,
      identificador: this.siguienteCodigo(
        'CP',
        (await this.accesoElementos.listarCasosPruebaPorProyecto(proyecto.id)).map((c) => c.identificador),
      ),
      nombre,
      descripcion: this.textoOpcional(dto.descripcion) ?? '',
      resultadoEsperado: this.textoOpcional(dto.resultadoEsperado),
      resultadoAceptable: dto.resultadoAceptable ?? '',
      resultadoOptimo: dto.resultadoOptimo ?? '',
      estado: this.valorPermitido(dto.estado, ESTADOS_CASO_PRUEBA, 'PENDIENTE', 'estado'),
      requisitoSoftware: await this.resolverRequisito(dto.idRequisito, proyecto.id),
      tiposUsuario: await this.resolverTiposUsuario(dto.idTiposUsuario, proyecto.id),
    });

    const guardado = await this.guardarYNotificar(caso);
    return this.obtenerCasoPrueba(guardado.id, proyecto.id);
  }

  async actualizarCasoPrueba(
    idProyecto: string,
    idCaso: string,
    sesion: SesionUsuario,
    dto: CasoPruebaEntradaDTO,
  ) {
    const { proyecto } = await this.verificarAcceso(
      idProyecto,
      sesion,
      'casos-prueba',
      'editar',
      Object.keys(dto ?? {}),
    );
    const caso = await this.obtenerCasoPrueba(idCaso, proyecto.id);
    const idRequisitoAnterior = caso.requisitoSoftware?.id;

    if (dto?.nombre !== undefined) {
      caso.nombre = this.nombreObligatorio(
        dto.nombre,
        'El nombre del caso de prueba es obligatorio',
      );
    }
    if (dto?.descripcion !== undefined) {
      caso.descripcion = this.textoOpcional(dto.descripcion) ?? '';
    }
    if (dto?.resultadoEsperado !== undefined) {
      caso.resultadoEsperado = this.textoOpcional(dto.resultadoEsperado);
    }
    if (dto?.resultadoAceptable !== undefined) {
      caso.resultadoAceptable = dto.resultadoAceptable;
    }
    if (dto?.resultadoOptimo !== undefined) {
      caso.resultadoOptimo = dto.resultadoOptimo;
    }
    if (dto?.estado !== undefined) {
      caso.estado = this.valorPermitido(dto.estado, ESTADOS_CASO_PRUEBA, 'PENDIENTE', 'estado');
    }
    if (dto?.idRequisito !== undefined) {
      caso.requisitoSoftware = await this.resolverRequisito(dto.idRequisito, proyecto.id);
    }
    if (dto?.idTiposUsuario !== undefined) {
      caso.tiposUsuario = await this.resolverTiposUsuario(dto.idTiposUsuario, proyecto.id);
    }

    await this.guardarYNotificar(caso);
    if (idRequisitoAnterior && idRequisitoAnterior !== caso.requisitoSoftware?.id) {
      await this.gestorAlarmas.actualizar(
        await this.obtenerRequisito(idRequisitoAnterior, proyecto.id),
      );
    }
    return this.obtenerCasoPrueba(caso.id, proyecto.id);
  }

  async eliminarCasoPrueba(idProyecto: string, idCaso: string, sesion: SesionUsuario) {
    const { proyecto } = await this.verificarAcceso(idProyecto, sesion, 'casos-prueba', 'eliminar');
    const caso = await this.obtenerCasoPrueba(idCaso, proyecto.id);
    const idRequisito = caso.requisitoSoftware?.id;
    await this.accesoElementos.eliminarElemento(caso);
    this.gestorAlarmas.eliminarElemento(caso.id);
    if (idRequisito) {
      await this.gestorAlarmas.actualizar(await this.obtenerRequisito(idRequisito, proyecto.id));
    }
  }

  // ---------- Utilidades internas ----------

  private async verificarAcceso(
    idProyecto: unknown,
    sesion: SesionUsuario,
    tipo?: TipoElementoRuta,
    accion?: keyof Pick<PermisoElemento, 'crear' | 'editar' | 'eliminar'>,
    camposSolicitados: string[] = [],
  ): Promise<{ proyecto: Proyecto; permisos: PermisosElementos }> {
    const proyecto = esUuid(idProyecto) ? await this.accesoProyectos.buscarPorId(idProyecto) : null;
    if (!proyecto) {
      throw new ErrorNegocio('Proyecto no encontrado', 404);
    }
    if (sesion.esAdministrador) {
      return { proyecto, permisos: permisosPorRol([], true) };
    }

    const participacion = await this.accesoParticipaciones.buscarPorProyectoYUsuario(
      proyecto.id,
      sesion.id,
    );
    if (!participacion) {
      throw new ErrorNegocio('No tienes acceso a este proyecto', 403);
    }
    const permisos = participacion.permiso === 'EDITOR'
      ? permisosPorRol(participacion.roles.map((rol) => rol.nombre), false)
      : permisosVacios();
    if (tipo && accion && !permisos[tipo][accion]) {
      const motivo = participacion.permiso !== 'EDITOR'
        ? 'Necesitas permiso de editor para modificar los elementos'
        : 'Tu rol no permite realizar esta acción en el elemento';
      throw new ErrorNegocio(motivo, 403);
    }
    if (tipo && accion === 'editar' && permisos[tipo].camposEditables !== null) {
      const camposNoPermitidos = camposSolicitados.filter(
        (campo) => !permisos[tipo!].camposEditables!.includes(campo),
      );
      if (camposNoPermitidos.length > 0) {
        throw new ErrorNegocio('Tu rol solo puede modificar los campos permitidos', 403);
      }
    }
    return { proyecto, permisos };
  }

  private async obtenerModulo(id: unknown, idProyecto: string): Promise<Modulo> {
    const modulo = esUuid(id)
      ? await this.accesoElementos.buscarPorTipo('Modulo', id, idProyecto)
      : null;
    if (!(modulo instanceof Modulo)) {
      throw new ErrorNegocio('Módulo no encontrado', 404);
    }
    return modulo;
  }

  private async obtenerRequisito(id: unknown, idProyecto: string): Promise<RequisitoSoftware> {
    const requisito = esUuid(id)
      ? await this.accesoElementos.buscarPorTipo('RequisitoSoftware', id, idProyecto)
      : null;
    if (!(requisito instanceof RequisitoSoftware)) {
      throw new ErrorNegocio('Requisito no encontrado', 404);
    }
    return requisito;
  }

  private async obtenerCasoPrueba(id: unknown, idProyecto: string): Promise<CasoPrueba> {
    const caso = esUuid(id)
      ? await this.accesoElementos.buscarPorTipo('CasoPrueba', id, idProyecto)
      : null;
    if (!(caso instanceof CasoPrueba)) {
      throw new ErrorNegocio('Caso de prueba no encontrado', 404);
    }
    return caso;
  }

  private async obtenerHito(id: unknown, idProyecto: string): Promise<Hito> {
    const hito = esUuid(id)
      ? await this.accesoElementos.buscarPorTipo('Hito', id, idProyecto)
      : null;
    if (!(hito instanceof Hito)) {
      throw new ErrorNegocio('Hito no encontrado', 404);
    }
    return hito;
  }

  private async obtenerTipoUsuario(id: unknown, idProyecto: string): Promise<TipoUsuario> {
    const tipoUsuario = esUuid(id)
      ? await this.accesoElementos.buscarPorTipo('TipoUsuario', id, idProyecto)
      : null;
    if (!(tipoUsuario instanceof TipoUsuario)) {
      throw new ErrorNegocio('Tipo de usuario no encontrado', 404);
    }
    return tipoUsuario;
  }

  private async obtenerRequisitoUsuario(id: unknown, idProyecto: string): Promise<RequisitoUsuario> {
    const requisito = esUuid(id)
      ? await this.accesoElementos.buscarRequisitoUsuarioPorId(id, idProyecto)
      : null;
    if (!requisito) throw new ErrorNegocio('Requisito de usuario no encontrado', 404);
    return requisito;
  }

  /** null o vacío quita la asociación; un id válido debe existir en el mismo proyecto. */
  private async resolverModulo(id: unknown, idProyecto: string): Promise<Modulo | null> {
    if (id === undefined || id === null || id === '') {
      return null;
    }
    if (!esUuid(id)) {
      throw new ErrorNegocio('El módulo indicado no es válido');
    }
    const modulo = await this.accesoElementos.buscarPorTipo('Modulo', id, idProyecto);
    if (!(modulo instanceof Modulo)) {
      throw new ErrorNegocio('El módulo indicado no existe en este proyecto');
    }
    return modulo;
  }

  private async resolverRequisito(
    id: unknown,
    idProyecto: string,
  ): Promise<RequisitoSoftware | null> {
    if (id === undefined || id === null || id === '') {
      return null;
    }
    if (!esUuid(id)) {
      throw new ErrorNegocio('El requisito indicado no es válido');
    }
    const requisito = await this.accesoElementos.buscarPorTipo('RequisitoSoftware', id, idProyecto);
    if (!(requisito instanceof RequisitoSoftware)) {
      throw new ErrorNegocio('El requisito indicado no existe en este proyecto');
    }
    return requisito;
  }

  private async resolverHito(id: unknown, idProyecto: string): Promise<Hito | null> {
    if (id === undefined || id === null || id === '') return null;
    if (!esUuid(id)) {
      throw new ErrorNegocio('El hito indicado no es válido');
    }
    const hito = await this.accesoElementos.buscarPorTipo('Hito', id, idProyecto);
    if (!(hito instanceof Hito)) {
      throw new ErrorNegocio('El hito indicado no existe en este proyecto');
    }
    return hito;
  }

  private async resolverTiposUsuario(ids: unknown, idProyecto: string): Promise<TipoUsuario[]> {
    if (ids === undefined || ids === null) return [];
    if (!Array.isArray(ids)) throw new ErrorNegocio('Los tipos de usuario indicados no son válidos');
    const unicos = [...new Set(ids)];
    return Promise.all(
      unicos.map(async (id) => {
        const tipoUsuario = await this.obtenerTipoUsuario(id, idProyecto);
        return tipoUsuario;
      }),
    );
  }

  private fechasHito(
    fechaInicio: unknown,
    fechaFin: unknown,
  ): { fechaInicio: Date; fechaFin: Date } {
    const inicio = this.fechaValida(fechaInicio, 'fecha de inicio');
    const fin = this.fechaValida(fechaFin, 'fecha de fin');
    if (inicio > fin) throw new ErrorNegocio('La fecha de fin debe ser igual o posterior a la de inicio');
    return {
      fechaInicio: new Date(`${inicio}T00:00:00.000Z`),
      fechaFin: new Date(`${fin}T00:00:00.000Z`),
    };
  }

  private fechaValida(valor: unknown, campo: string): string {
    if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
      throw new ErrorNegocio(`La ${campo} del hito debe tener formato AAAA-MM-DD`);
    }
    const fecha = new Date(`${valor}T00:00:00.000Z`);
    if (Number.isNaN(fecha.getTime()) || fecha.toISOString().slice(0, 10) !== valor) {
      throw new ErrorNegocio(`La ${campo} del hito no es válida`);
    }
    return valor;
  }

  private fechaISO(fecha: Date): string {
    return fecha instanceof Date ? fecha.toISOString().slice(0, 10) : String(fecha).slice(0, 10);
  }

  private cantidadValida(valor: unknown): number {
    if (typeof valor !== 'number' || !Number.isInteger(valor) || valor < 0) {
      throw new ErrorNegocio('La cantidad debe ser un número entero mayor o igual a cero');
    }
    return valor;
  }

  private nombreObligatorio(valor: unknown, mensaje: string): string {
    if (!textoNoVacio(valor)) {
      throw new ErrorNegocio(mensaje);
    }
    return valor.trim();
  }

  private textoOpcional(valor: unknown): string | null {
    return textoNoVacio(valor) ? valor.trim() : null;
  }

  private valorPermitido<T extends string>(
    valor: unknown,
    permitidos: readonly T[],
    porDefecto: T,
    campo: string,
  ): T {
    if (valor === undefined || valor === null || valor === '') {
      return porDefecto;
    }
    if (!permitidos.includes(valor as T)) {
      throw new ErrorNegocio(`El campo ${campo} debe ser uno de: ${permitidos.join(', ')}`);
    }
    return valor as T;
  }

  private costoValido(valor: unknown): number {
    if (typeof valor !== 'number' || !Number.isFinite(valor) || valor < 0) {
      throw new ErrorNegocio('El costo debe ser un número mayor o igual a cero');
    }
    return valor;
  }

  /** Genera REQ-001, MOD-001, CP-001... tomando el mayor número ya usado en el proyecto. */
  private siguienteCodigo(prefijo: string, existentes: string[]): string {
    const mayor = existentes
      .map((codigo) => Number(codigo.split('-')[1]))
      .filter((n) => Number.isInteger(n))
      .reduce((max, n) => Math.max(max, n), 0);
    return `${prefijo}-${String(mayor + 1).padStart(3, '0')}`;
  }
}
