import { ElementoProyecto, type ObservadorElemento } from '../../data/entidades/ElementoProyecto';
import { CasoPrueba } from '../../data/entidades/CasoPrueba';
import { RequisitoSoftware } from '../../data/entidades/RequisitoSoftware';
import { RequisitoUsuario } from '../../data/entidades/RequisitoUsuario';
import { AccesoElementos } from '../../data/repositorios/AccesoElementos';
import type { Alarma, TipoAlarma } from './Alarma';

export class GestorAlarmas implements ObservadorElemento {
  private static instancia?: GestorAlarmas;
  private readonly alarmasPorElemento = new Map<string, Alarma[]>();

  private constructor(private readonly accesoElementos = new AccesoElementos()) {}

  static getInstancia(): GestorAlarmas {
    return (this.instancia ??= new GestorAlarmas());
  }

  async actualizar(elemento: ElementoProyecto): Promise<void> {
    if (elemento instanceof CasoPrueba) {
      if (elemento.requisitoSoftware) {
        await this.evaluarInconsistencias(elemento.requisitoSoftware);
      }
      return;
    }

    if (elemento instanceof RequisitoSoftware || elemento instanceof RequisitoUsuario) {
      await this.evaluarInconsistencias(elemento);
    }
  }

  async evaluarInconsistencias(
    elemento: RequisitoSoftware | RequisitoUsuario,
  ): Promise<Alarma[]> {
    const alarmas: Alarma[] = [];
    const agregar = (tipo: TipoAlarma, mensaje: string) =>
      alarmas.push({
        id: `${elemento.id}:${tipo}`,
        idElemento: elemento.id,
        tipo,
        mensaje,
      });

    if (!elemento.hito) {
      agregar(
        'REQUISITO_SIN_HITO',
        `El requisito "${elemento.nombre}" no está asociado a un hito`,
      );
    }

    const casosPrueba = await this.accesoElementos.buscarCasosPruebaPorRequisito(elemento);
    if (casosPrueba.length === 0) {
      agregar(
        'REQUISITO_SIN_CASOS_PRUEBA',
        `El requisito "${elemento.nombre}" no tiene casos de prueba`,
      );
    }

    this.alarmasPorElemento.set(elemento.id, alarmas);
    return alarmas;
  }

  obtenerAlarmasPorElemento(idElemento: string): Alarma[] {
    return [...(this.alarmasPorElemento.get(idElemento) ?? [])];
  }

  eliminarElemento(idElemento: string): void {
    this.alarmasPorElemento.delete(idElemento);
  }
}
