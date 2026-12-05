import { Router } from 'express';
import { ControladorUsuario } from '../controladores/ControladorUsuario';
import { autenticar, requiereAdministrador } from '../middlewares/autenticacion';

const usuarioControlador = new ControladorUsuario();

const rutas = Router();

rutas.get('/', autenticar, requiereAdministrador, (req, res) => usuarioControlador.listarUsuarios(req, res));
rutas.post('/', autenticar, requiereAdministrador, (req, res) => usuarioControlador.crearUsuario(req, res));
rutas.get('/cursos', autenticar, requiereAdministrador, (req, res) => usuarioControlador.listarCursos(req, res));

export default rutas;