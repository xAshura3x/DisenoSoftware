import { ConexionBD } from '../database/ConexionBD';
import { CasoPrueba } from '../entidades/CasoPrueba';
import { ElementoProyecto } from '../entidades/ElementoProyecto';
import { Hito } from '../entidades/Hito';
import { Modulo } from '../entidades/Modulo';
import { RequisitoSoftware } from '../entidades/RequisitoSoftware';
import { RequisitoUsuario } from '../entidades/RequisitoUsuario';
import { TipoUsuario } from '../entidades/TipoUsuario';

export type TipoElemento =
  | 'TipoUsuario'
  | 'Hito'
  | 'RequisitoSoftware'
  | 'Modulo'
  | 'RequisitoUsuario'
  | 'CasoPrueba';

export class AccesoElementos {
  private get dataSource() {
    return ConexionBD.getInstancia().dataSource;
  }

  async guardarElemento(elemento: ElementoProyecto): Promise<ElementoProyecto> {
    if (elemento instanceof TipoUsuario) return this.dataSource.getRepository(TipoUsuario).save(elemento);
    if (elemento instanceof Hito) return this.dataSource.getRepository(Hito).save(elemento);
    if (elemento instanceof RequisitoSoftware) {
      return this.dataSource.getRepository(RequisitoSoftware).save(elemento);
    }
    if (elemento instanceof Modulo) return this.dataSource.getRepository(Modulo).save(elemento);
    if (elemento instanceof RequisitoUsuario) {
      return this.dataSource.getRepository(RequisitoUsuario).save(elemento);
    }
    if (elemento instanceof CasoPrueba) return this.dataSource.getRepository(CasoPrueba).save(elemento);
    throw new Error(`No hay un repositorio configurado para ${elemento.constructor.name}`);
  }

  async eliminarElemento(elemento: ElementoProyecto): Promise<void> {
    if (elemento instanceof TipoUsuario) {
      await this.dataSource.getRepository(TipoUsuario).remove(elemento);
      return;
    }
    if (elemento instanceof Hito) {
      await this.dataSource.getRepository(Hito).remove(elemento);
      return;
    }
    if (elemento instanceof RequisitoUsuario) {
      await this.dataSource.getRepository(RequisitoUsuario).remove(elemento);
      return;
    }
    if (elemento instanceof RequisitoSoftware) {
      await this.dataSource.getRepository(RequisitoSoftware).remove(elemento);
      return;
    }
    if (elemento instanceof Modulo) {
      await this.dataSource.getRepository(Modulo).remove(elemento);
      return;
    }
    if (elemento instanceof CasoPrueba) {
      await this.dataSource.getRepository(CasoPrueba).remove(elemento);
      return;
    }
    throw new Error(`No hay un repositorio configurado para eliminar ${elemento.constructor.name}`);
  }

  buscarPorTipo(
    tipo: TipoElemento,
    id: string,
    idProyecto?: string,
  ): Promise<ElementoProyecto | null> {
    const where = idProyecto ? { id, proyecto: { id: idProyecto } } : { id };
    switch (tipo) {
      case 'TipoUsuario':
        return this.dataSource
          .getRepository(TipoUsuario)
          .findOne({ where, relations: { proyecto: true } });
      case 'Hito':
        return this.dataSource.getRepository(Hito).findOne({ where, relations: { proyecto: true } });
      case 'RequisitoSoftware':
        return this.dataSource
          .getRepository(RequisitoSoftware)
          .findOne({ where, relations: { proyecto: true, hito: true, modulo: true } });
      case 'Modulo':
        return this.dataSource
          .getRepository(Modulo)
          .findOne({ where, relations: { proyecto: true } });
      case 'RequisitoUsuario':
        return this.dataSource
          .getRepository(RequisitoUsuario)
          .findOne({ where, relations: { proyecto: true, hito: true, tiposUsuario: true } });
      case 'CasoPrueba':
        return this.dataSource
          .getRepository(CasoPrueba)
          .findOne({ where, relations: { proyecto: true, requisitoSoftware: true, tiposUsuario: true } });
    }
    throw new Error(`Tipo de elemento no soportado: ${tipo}`);
  }

  async buscarPorProyecto(idProyecto: string): Promise<ElementoProyecto[]> {
    const consultas = await Promise.all([
      this.dataSource.getRepository(TipoUsuario).find({ where: { proyecto: { id: idProyecto } } }),
      this.dataSource.getRepository(Hito).find({ where: { proyecto: { id: idProyecto } } }),
      this.dataSource
        .getRepository(RequisitoSoftware)
        .find({ where: { proyecto: { id: idProyecto } } }),
      this.dataSource.getRepository(Modulo).find({ where: { proyecto: { id: idProyecto } } }),
      this.dataSource
        .getRepository(RequisitoUsuario)
        .find({ where: { proyecto: { id: idProyecto } } }),
      this.dataSource.getRepository(CasoPrueba).find({ where: { proyecto: { id: idProyecto } } }),
    ]);
    return consultas.flat();
  }

  listarRequisitosSoftwarePorProyecto(idProyecto: string): Promise<RequisitoSoftware[]> {
    return this.dataSource.getRepository(RequisitoSoftware).find({
      where: { proyecto: { id: idProyecto } },
      relations: { proyecto: true, hito: true, modulo: true },
      order: { identificador: 'ASC' },
    });
  }

  listarModulosPorProyecto(idProyecto: string): Promise<Modulo[]> {
    return this.dataSource.getRepository(Modulo).find({
      where: { proyecto: { id: idProyecto } },
      order: { identificador: 'ASC' },
    });
  }

  listarCasosPruebaPorProyecto(idProyecto: string): Promise<CasoPrueba[]> {
    return this.dataSource.getRepository(CasoPrueba).find({
      where: { proyecto: { id: idProyecto } },
      relations: { proyecto: true, requisitoSoftware: true, tiposUsuario: true },
      order: { identificador: 'ASC' },
    });
  }

  listarHitosPorProyecto(idProyecto: string): Promise<Hito[]> {
    return this.dataSource.getRepository(Hito).find({
      where: { proyecto: { id: idProyecto } },
      order: { identificador: 'ASC' },
    });
  }

  listarTiposUsuarioPorProyecto(idProyecto: string): Promise<TipoUsuario[]> {
    return this.dataSource.getRepository(TipoUsuario).find({
      where: { proyecto: { id: idProyecto } },
      order: { identificador: 'ASC' },
    });
  }

  listarRequisitosUsuarioPorProyecto(idProyecto: string): Promise<RequisitoUsuario[]> {
    return this.dataSource.getRepository(RequisitoUsuario).find({
      where: { proyecto: { id: idProyecto } },
      relations: { proyecto: true, hito: true, tiposUsuario: true },
      order: { identificador: 'ASC' },
    });
  }

  buscarRequisitoUsuarioPorId(id: string, idProyecto: string): Promise<RequisitoUsuario | null> {
    return this.dataSource.getRepository(RequisitoUsuario).findOne({
      where: { id, proyecto: { id: idProyecto } },
      relations: { proyecto: true, hito: true, tiposUsuario: true },
    });
  }

  buscarCasosPruebaPorRequisito(
    requisito: RequisitoSoftware | RequisitoUsuario,
  ): Promise<CasoPrueba[]> {
    const casos = this.dataSource.getRepository(CasoPrueba);
    if (requisito instanceof RequisitoSoftware) {
      return casos.find({ where: { requisitoSoftware: { id: requisito.id } } });
    }
    if (requisito instanceof RequisitoUsuario) {
      return casos
        .createQueryBuilder('caso')
        .innerJoin('caso.requisitoSoftware', 'requisitoSoftware')
        .innerJoin('requisitoSoftware.requisitosUsuario', 'requisitoUsuario')
        .where('requisitoUsuario.id = :id', { id: requisito.id })
        .getMany();
    }
    return Promise.resolve([]);
  }
}
