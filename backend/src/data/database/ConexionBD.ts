import 'reflect-metadata';
import config from '../../config/env.config';
import { DataSource } from 'typeorm';
import { opcionesDataSource } from './opciones';

export class ConexionBD {
  private static instancia?: ConexionBD;
  readonly dataSource: DataSource;

  private constructor() {
    this.dataSource = new DataSource(opcionesDataSource(config.databaseUrl));
  }

  static getInstancia(): ConexionBD {
    return (this.instancia ??= new ConexionBD());
  }

  async iniciar(): Promise<void> {
    if (!this.dataSource.isInitialized) {
      await this.dataSource.initialize();
    }
  }

  async cerrar(): Promise<void> {
    if (this.dataSource.isInitialized) {
      await this.dataSource.destroy();
    }
  }

  consultar(sql: string, params: unknown[] = []): Promise<unknown> {
    return this.dataSource.query(sql, params);
  }
}
