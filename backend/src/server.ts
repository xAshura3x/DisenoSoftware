import 'reflect-metadata';
import config from './config/env.config';
import { app } from './app';
import { ConexionBD } from './data/database/ConexionBD';

async function main(): Promise<void> {
  await ConexionBD.getInstancia().iniciar();
  const puerto = Number(config.port ?? 3000);
  app.listen(puerto, () => console.log(`API escuchando en http://localhost:${puerto}`));
}

main().catch((error) => {
  console.error('No se pudo iniciar el servidor:', error);
  process.exit(1);
});
