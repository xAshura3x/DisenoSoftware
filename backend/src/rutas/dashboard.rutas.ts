import { Router } from 'express';
import { ControladorProyecto } from '../controladores/ControladorProyecto';
import { autenticar } from '../middlewares/autenticacion';
import { asincrono } from '../middlewares/manejoErrores';

const controlador = new ControladorProyecto();

const rutas = Router();

rutas.get('/', autenticar, asincrono((req, res) => controlador.obtenerDashboard(req, res)));

export default rutas;