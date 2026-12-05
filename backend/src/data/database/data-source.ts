import 'reflect-metadata';
import { DataSource } from 'typeorm';
import config from '../../config/env.config';
import { opcionesDataSource } from './opciones';

export default new DataSource(
  opcionesDataSource(process.env.DATABASE_URL_MIGRACIONES ?? config.databaseUrl),
);
