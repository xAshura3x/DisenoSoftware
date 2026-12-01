import type {
  CasoPruebaEntradaDTO,
  ModuloEntradaDTO,
  RequisitoEntradaDTO,
} from '../../dtos/elemento.dto';
import type { SesionUsuario } from '../../dtos/usuario.dto';
import { CasoPrueba, ESTADOS_CASO_PRUEBA } from '../../data/entidades/CasoPrueba';
import { Modulo } from '../../data/entidades/Modulo';
import type { Proyecto } from '../../data/entidades/Proyecto';
import {
  ESTADOS_REQUISITO,
  PRIORIDADES_REQUISITO,
  Requisito,
  TIPOS_REQUISITO,
} from '../../data/entidades/Requisito';
import { AccesoCasosPrueba } from '../../data/repositorios/AccesoCasosPrueba';
import { AccesoModulos } from '../../data/repositorios/AccesoModulos';
import { AccesoParticipaciones } from '../../data/repositorios/AccesoParticipaciones';
import { AccesoProyectos } from '../../data/repositorios/AccesoProyectos';
import { AccesoRequisitos } from '../../data/repositorios/AccesoRequisitos';
import { ErrorNegocio } from '../../utilidades/ErrorNegocio';
import { esUuid, textoNoVacio } from '../../utilidades/validaciones';

export interface ElementosProyecto {
  proyecto: Proyecto;
  puedeEditar: boolean;
  requisitos: Requisito[];
  modulos: Modulo[];
  casosPrueba: CasoPrueba[];
}

/**
 * Administra los elementos de un proyecto: requisitos, módulos y casos de prueba
 * (RU0013). Ver un proyecto exige ser administrador o integrante; crear, editar y
 * eliminar exige ser administrador o integrante con permiso EDITOR.
 */
export class GestorElementos {
  constructor(
    private readonly accesoProyectos = new AccesoProyectos(),
    private readonly accesoParticipaciones = new AccesoParticipaciones(),
    private readonly accesoRequisitos = new AccesoRequisitos(),
    private readonly accesoModulos = new AccesoModulos(),
    private readonly accesoCasos = new AccesoCasosPrueba(),
  ) {}

  // ---------- Consulta ----------

  async listarElementos(idProyecto: string, sesion: SesionUsuario): Promise<ElementosProyecto> {
    const { proyecto, puedeEditar } = await this.verificarAcceso(idProyecto, sesion);
    const [requisitos, modulos, casosPrueba] = await Promise.all([
      this.accesoRequisitos.listarPorProyecto(proyecto.id),
      this.accesoModulos.listarPorProyecto(proyecto.id),
      this.accesoCasos.listarPorProyecto(proyecto.id),
    ]);
    return { proyecto, puedeEditar, requisitos, modulos, casosPrueba };
  }

  // ---------- Módulos ----------

  async crearModulo(idProyecto: string, sesion: SesionUsuario, dto: ModuloEntradaDTO) {
    const { proyecto } = await this.verificarAcceso(idProyecto, sesion, true);
    const nombre = this.nombreObligatorio(dto?.nombre, 'El nombre del módulo es obligatorio');

    const modulo = new Modulo();
    modulo.proyecto = proyecto;
    modulo.codigo = this.siguienteCodigo(
      'MOD',
      (await this.accesoModulos.listarPorProyecto(proyecto.id)).map((m) => m.codigo),
    );
    modulo.nombre = nombre;
    modulo.descripcion = this.textoOpcional(dto.descripcion);
    return this.accesoModulos.guardar(modulo);
  }

  async actualizarModulo(
    idProyecto: string,
    idModulo: string,
    sesion: SesionUsuario,
    dto: ModuloEntradaDTO,
  ) {
    const { proyecto } = await this.verificarAcceso(idProyecto, sesion, true);
    const modulo = await this.obtenerModulo(idModulo, proyecto.id);

    if (dto?.nombre !== undefined) {
      modulo.nombre = this.nombreObligatorio(dto.nombre, 'El nombre del módulo es obligatorio');
    }
    if (dto?.descripcion !== undefined) {
      modulo.descripcion = this.textoOpcional(dto.descripcion);
    }
    return this.accesoModulos.guardar(modulo);
  }

  async eliminarModulo(idProyecto: string, idModulo: string, sesion: SesionUsuario) {
    const { proyecto } = await this.verificarAcceso(idProyecto, sesion, true);
    await this.accesoModulos.eliminar(await this.obtenerModulo(idModulo, proyecto.id));
  }

  // ---------- Requisitos ----------

  async crearRequisito(idProyecto: string, sesion: SesionUsuario, dto: RequisitoEntradaDTO) {
    const { proyecto } = await this.verificarAcceso(idProyecto, sesion, true);
    const nombre = this.nombreObligatorio(dto?.nombre, 'El nombre del requisito es obligatorio');

    const requisito = new Requisito();
    requisito.proyecto = proyecto;
    requisito.codigo = this.siguienteCodigo(
      'REQ',
      (await this.accesoRequisitos.listarPorProyecto(proyecto.id)).map((r) => r.codigo),
    );
    requisito.nombre = nombre;
    requisito.descripcion = this.textoOpcional(dto.descripcion);
    requisito.tipo = this.valorPermitido(dto.tipo, TIPOS_REQUISITO, 'FUNCIONAL', 'tipo');
    requisito.prioridad = this.valorPermitido(
      dto.prioridad,
      PRIORIDADES_REQUISITO,
      'MEDIA',
      'prioridad',
    );
    requisito.estado = this.valorPermitido(dto.estado, ESTADOS_REQUISITO, 'BORRADOR', 'estado');
    requisito.modulo = await this.resolverModulo(dto.idModulo, proyecto.id);

    const guardado = await this.accesoRequisitos.guardar(requisito);
    return this.obtenerRequisito(guardado.id, proyecto.id);
  }

  async actualizarRequisito(
    idProyecto: string,
    idRequisito: string,
    sesion: SesionUsuario,
    dto: RequisitoEntradaDTO,
  ) {
    const { proyecto } = await this.verificarAcceso(idProyecto, sesion, true);
    const requisito = await this.obtenerRequisito(idRequisito, proyecto.id);

    if (dto?.nombre !== undefined) {
      requisito.nombre = this.nombreObligatorio(
        dto.nombre,
        'El nombre del requisito es obligatorio',
      );
    }
    if (dto?.descripcion !== undefined) {
      requisito.descripcion = this.textoOpcional(dto.descripcion);
    }
    if (dto?.tipo !== undefined) {
      requisito.tipo = this.valorPermitido(dto.tipo, TIPOS_REQUISITO, 'FUNCIONAL', 'tipo');
    }
    if (dto?.prioridad !== undefined) {
      requisito.prioridad = this.valorPermitido(
        dto.prioridad,
        PRIORIDADES_REQUISITO,
        'MEDIA',
        'prioridad',
      );
    }
    if (dto?.estado !== undefined) {
      requisito.estado = this.valorPermitido(dto.estado, ESTADOS_REQUISITO, 'BORRADOR', 'estado');
    }
    if (dto?.idModulo !== undefined) {
      requisito.modulo = await this.resolverModulo(dto.idModulo, proyecto.id);
    }

    await this.accesoRequisitos.guardar(requisito);
    return this.obtenerRequisito(requisito.id, proyecto.id);
  }

  async eliminarRequisito(idProyecto: string, idRequisito: string, sesion: SesionUsuario) {
    const { proyecto } = await this.verificarAcceso(idProyecto, sesion, true);
    await this.accesoRequisitos.eliminar(await this.obtenerRequisito(idRequisito, proyecto.id));
  }

  // ---------- Casos de prueba ----------

  async crearCasoPrueba(idProyecto: string, sesion: SesionUsuario, dto: CasoPruebaEntradaDTO) {
    const { proyecto } = await this.verificarAcceso(idProyecto, sesion, true);
    const nombre = this.nombreObligatorio(
      dto?.nombre,
      'El nombre del caso de prueba es obligatorio',
    );

    const caso = new CasoPrueba();
    caso.proyecto = proyecto;
    caso.codigo = this.siguienteCodigo(
      'CP',
      (await this.accesoCasos.listarPorProyecto(proyecto.id)).map((c) => c.codigo),
    );
    caso.nombre = nombre;
    caso.descripcion = this.textoOpcional(dto.descripcion);
    caso.resultadoEsperado = this.textoOpcional(dto.resultadoEsperado);
    caso.estado = this.valorPermitido(dto.estado, ESTADOS_CASO_PRUEBA, 'PENDIENTE', 'estado');
    caso.requisito = await this.resolverRequisito(dto.idRequisito, proyecto.id);

    const guardado = await this.accesoCasos.guardar(caso);
    return this.obtenerCasoPrueba(guardado.id, proyecto.id);
  }

  async actualizarCasoPrueba(
    idProyecto: string,
    idCaso: string,
    sesion: SesionUsuario,
    dto: CasoPruebaEntradaDTO,
  ) {
    const { proyecto } = await this.verificarAcceso(idProyecto, sesion, true);
    const caso = await this.obtenerCasoPrueba(idCaso, proyecto.id);

    if (dto?.nombre !== undefined) {
      caso.nombre = this.nombreObligatorio(
        dto.nombre,
        'El nombre del caso de prueba es obligatorio',
      );
    }
    if (dto?.descripcion !== undefined) {
      caso.descripcion = this.textoOpcional(dto.descripcion);
    }
    if (dto?.resultadoEsperado !== undefined) {
      caso.resultadoEsperado = this.textoOpcional(dto.resultadoEsperado);
    }
    if (dto?.estado !== undefined) {
      caso.estado = this.valorPermitido(dto.estado, ESTADOS_CASO_PRUEBA, 'PENDIENTE', 'estado');
    }
    if (dto?.idRequisito !== undefined) {
      caso.requisito = await this.resolverRequisito(dto.idRequisito, proyecto.id);
    }

    await this.accesoCasos.guardar(caso);
    return this.obtenerCasoPrueba(caso.id, proyecto.id);
  }

  async eliminarCasoPrueba(idProyecto: string, idCaso: string, sesion: SesionUsuario) {
    const { proyecto } = await this.verificarAcceso(idProyecto, sesion, true);
    await this.accesoCasos.eliminar(await this.obtenerCasoPrueba(idCaso, proyecto.id));
  }

  // ---------- Utilidades internas ----------

  private async verificarAcceso(
    idProyecto: unknown,
    sesion: SesionUsuario,
    escritura = false,
  ): Promise<{ proyecto: Proyecto; puedeEditar: boolean }> {
    const proyecto = esUuid(idProyecto) ? await this.accesoProyectos.buscarPorId(idProyecto) : null;
    if (!proyecto) {
      throw new ErrorNegocio('Proyecto no encontrado', 404);
    }
    if (sesion.esAdministrador) {
      return { proyecto, puedeEditar: true };
    }

    const participacion = await this.accesoParticipaciones.buscarPorProyectoYUsuario(
      proyecto.id,
      sesion.id,
    );
    if (!participacion) {
      throw new ErrorNegocio('No tienes acceso a este proyecto', 403);
    }
    const puedeEditar = participacion.permiso === 'EDITOR';
    if (escritura && !puedeEditar) {
      throw new ErrorNegocio('Necesitas permiso de editor para modificar los elementos', 403);
    }
    return { proyecto, puedeEditar };
  }

  private async obtenerModulo(id: unknown, idProyecto: string): Promise<Modulo> {
    const modulo = esUuid(id) ? await this.accesoModulos.buscarPorId(id, idProyecto) : null;
    if (!modulo) {
      throw new ErrorNegocio('Módulo no encontrado', 404);
    }
    return modulo;
  }

  private async obtenerRequisito(id: unknown, idProyecto: string): Promise<Requisito> {
    const requisito = esUuid(id) ? await this.accesoRequisitos.buscarPorId(id, idProyecto) : null;
    if (!requisito) {
      throw new ErrorNegocio('Requisito no encontrado', 404);
    }
    return requisito;
  }

  private async obtenerCasoPrueba(id: unknown, idProyecto: string): Promise<CasoPrueba> {
    const caso = esUuid(id) ? await this.accesoCasos.buscarPorId(id, idProyecto) : null;
    if (!caso) {
      throw new ErrorNegocio('Caso de prueba no encontrado', 404);
    }
    return caso;
  }

  /** null o vacío quita la asociación; un id válido debe existir en el mismo proyecto. */
  private async resolverModulo(id: unknown, idProyecto: string): Promise<Modulo | null> {
    if (id === undefined || id === null || id === '') {
      return null;
    }
    if (!esUuid(id)) {
      throw new ErrorNegocio('El módulo indicado no es válido');
    }
    const modulo = await this.accesoModulos.buscarPorId(id, idProyecto);
    if (!modulo) {
      throw new ErrorNegocio('El módulo indicado no existe en este proyecto');
    }
    return modulo;
  }

  private async resolverRequisito(id: unknown, idProyecto: string): Promise<Requisito | null> {
    if (id === undefined || id === null || id === '') {
      return null;
    }
    if (!esUuid(id)) {
      throw new ErrorNegocio('El requisito indicado no es válido');
    }
    const requisito = await this.accesoRequisitos.buscarPorId(id, idProyecto);
    if (!requisito) {
      throw new ErrorNegocio('El requisito indicado no existe en este proyecto');
    }
    return requisito;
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

  /** Genera REQ-001, MOD-001, CP-001... tomando el mayor número ya usado en el proyecto. */
  private siguienteCodigo(prefijo: string, existentes: string[]): string {
    const mayor = existentes
      .map((codigo) => Number(codigo.split('-')[1]))
      .filter((n) => Number.isInteger(n))
      .reduce((max, n) => Math.max(max, n), 0);
    return `${prefijo}-${String(mayor + 1).padStart(3, '0')}`;
  }
}
