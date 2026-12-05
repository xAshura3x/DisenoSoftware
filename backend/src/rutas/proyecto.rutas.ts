import { Router } from 'express';
import { ControladorProyecto } from '../controladores/ControladorProyecto';
import { autenticar, requiereAdministrador } from '../middlewares/autenticacion';
import { asincrono } from '../middlewares/manejoErrores';

const proyectoControlador = new ControladorProyecto();

const rutas = Router();

rutas.get('/', autenticar, asincrono((req, res) => proyectoControlador.listarProyectos(req, res)));
rutas.post('/', autenticar, requiereAdministrador, asincrono((req, res) => proyectoControlador.crearProyecto(req, res)));
rutas.get('/roles', autenticar, asincrono((req, res) => proyectoControlador.listarRoles(req, res)));
rutas.post('/:id/fase/avanzar', autenticar, asincrono((req, res) => proyectoControlador.avanzarFase(req, res)));
rutas.put('/:id', autenticar, requiereAdministrador, asincrono((req, res) => proyectoControlador.actualizarProyecto(req, res)));
rutas.delete('/:id', autenticar, requiereAdministrador, asincrono((req, res) => proyectoControlador.eliminarProyecto(req, res)));
rutas.get('/:id/integrantes', autenticar, asincrono((req, res) => proyectoControlador.listarIntegrantes(req, res)));
rutas.post('/:id/integrantes', autenticar, requiereAdministrador, asincrono((req, res) => proyectoControlador.asignarMiembro(req, res)));
rutas.put('/:id/integrantes/:idParticipacion', autenticar, requiereAdministrador, asincrono((req, res) => proyectoControlador.actualizarIntegrante(req, res)));

export default rutas;