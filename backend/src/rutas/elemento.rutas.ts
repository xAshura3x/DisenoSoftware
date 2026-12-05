import { Router } from 'express';
import { ControladorElemento } from '../controladores/ControladorElemento';
import { autenticar } from '../middlewares/autenticacion';
import { asincrono } from '../middlewares/manejoErrores';

const controlador = new ControladorElemento();

const rutas = Router();

// Se monta en /api/proyectos
rutas.get('/:id/elementos', autenticar, asincrono((req, res) => controlador.listarElementos(req, res)));

rutas.post('/:id/hitos', autenticar, asincrono((req, res) => controlador.crearHito(req, res)));
rutas.put('/:id/hitos/:idElemento', autenticar, asincrono((req, res) => controlador.actualizarHito(req, res)));
rutas.delete('/:id/hitos/:idElemento', autenticar, asincrono((req, res) => controlador.eliminarHito(req, res)));

rutas.post('/:id/tipos-usuario', autenticar, asincrono((req, res) => controlador.crearTipoUsuario(req, res)));
rutas.put('/:id/tipos-usuario/:idElemento', autenticar, asincrono((req, res) => controlador.actualizarTipoUsuario(req, res)));
rutas.delete('/:id/tipos-usuario/:idElemento', autenticar, asincrono((req, res) => controlador.eliminarTipoUsuario(req, res)));

rutas.post('/:id/requisitos-usuario', autenticar, asincrono((req, res) => controlador.crearRequisitoUsuario(req, res)));
rutas.put('/:id/requisitos-usuario/:idElemento', autenticar, asincrono((req, res) => controlador.actualizarRequisitoUsuario(req, res)));
rutas.delete('/:id/requisitos-usuario/:idElemento', autenticar, asincrono((req, res) => controlador.eliminarRequisitoUsuario(req, res)));

rutas.post('/:id/modulos', autenticar, asincrono((req, res) => controlador.crearModulo(req, res)));
rutas.put('/:id/modulos/:idElemento', autenticar, asincrono((req, res) => controlador.actualizarModulo(req, res)));
rutas.delete('/:id/modulos/:idElemento', autenticar, asincrono((req, res) => controlador.eliminarModulo(req, res)));

rutas.post('/:id/requisitos', autenticar, asincrono((req, res) => controlador.crearRequisito(req, res)));
rutas.put('/:id/requisitos/:idElemento', autenticar, asincrono((req, res) => controlador.actualizarRequisito(req, res)));
rutas.delete('/:id/requisitos/:idElemento', autenticar, asincrono((req, res) => controlador.eliminarRequisito(req, res)));

rutas.post('/:id/casos-prueba', autenticar, asincrono((req, res) => controlador.crearCasoPrueba(req, res)));
rutas.put('/:id/casos-prueba/:idElemento', autenticar, asincrono((req, res) => controlador.actualizarCasoPrueba(req, res)));
rutas.delete('/:id/casos-prueba/:idElemento', autenticar, asincrono((req, res) => controlador.eliminarCasoPrueba(req, res)));

export default rutas;
