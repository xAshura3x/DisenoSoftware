import { Router } from 'express';
import { ControladorSesion } from '../controladores/ControladorSesion';
import { autenticar } from '../middlewares/autenticacion';
import { asincrono } from '../middlewares/manejoErrores';

const sesionControlador = new ControladorSesion();

const rutas = Router();

rutas.post('/login', asincrono((req, res) => sesionControlador.iniciarSesion(req, res)));
rutas.get('/me', autenticar, asincrono((req, res) => sesionControlador.obtenerSesion(req, res)));
rutas.post('/logout', asincrono((req, res) => sesionControlador.cerrarSesion(req, res)));

export default rutas;