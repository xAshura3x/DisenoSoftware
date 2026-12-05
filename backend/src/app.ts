import cookieParser from 'cookie-parser';
import config from './config/env.config';
import cors from 'cors';
import express from 'express';
import { manejarErrores, rutaNoEncontrada } from './middlewares/manejoErrores';
import usuarioRutas from './rutas/usuario.rutas';
import proyectoRutas from './rutas/proyecto.rutas';
import sesionRutas from './rutas/sesion.rutas';
import dashboardRutas from './rutas/dashboard.rutas';
import elementoRutas from './rutas/elemento.rutas';
import retroalimentacionRutas from './rutas/retroalimentacion.rutas';

export const app = express();

app.use(
    cors({ 
        origin: config.frontendUrl ?? 'http://localhost:5173',
        credentials: true
    }),
);

app.use(express.json());
app.use(cookieParser());

// Rutas Internas
app.use('/api/usuarios', usuarioRutas);
app.use('/api/proyectos', proyectoRutas);
app.use('/api/proyectos', elementoRutas);
app.use('/api/retroalimentaciones', retroalimentacionRutas);
app.use('/api/sesion', sesionRutas);
app.use('/api/dashboard', dashboardRutas);

app.use(rutaNoEncontrada);
app.use(manejarErrores);
