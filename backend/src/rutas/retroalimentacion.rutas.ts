import { Router } from 'express';
import { ControladorRetroalimentacion } from '../controladores/ControladorRetroalimentacion';
import { autenticar } from '../middlewares/autenticacion';
import { asincrono } from '../middlewares/manejoErrores';

const controlador = new ControladorRetroalimentacion();
const rutas = Router();

rutas.post('/', autenticar, asincrono((req, res) => controlador.guardar(req, res)));

export default rutas;
