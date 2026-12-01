import config from '../../config/env.config';
import path from 'node:path';
import type { DataSourceOptions } from 'typeorm';
import { ParticipacionProyecto } from '../entidades/ParticipacionProyecto';
import { Proyecto } from '../entidades/Proyecto';
import { Rol } from '../entidades/Rol';
import { Usuario } from '../entidades/Usuario';
import { Modulo } from '../entidades/Modulo';
import { Requisito } from '../entidades/Requisito';
import { CasoPrueba } from '../entidades/CasoPrueba';

export function opcionesDataSource(url: string | undefined): DataSourceOptions {
  if (!url) {
    throw new Error('Falta DATABASE_URL en el archivo .env');
  }
  return {
    type: 'postgres',
    url,
    ssl: process.env.DB_SSL === 'false' ? false : { rejectUnauthorized: false },
    uuidExtension: 'pgcrypto', 
    entities: [Usuario, Rol, Proyecto, ParticipacionProyecto, Modulo, Requisito, CasoPrueba],
    migrations: [path.join(__dirname, 'migraciones', '*.{ts,js}')],
    synchronize: false, 
  };
}
