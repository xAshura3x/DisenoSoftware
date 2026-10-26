import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

interface Config {
    port: number;
    nodeEnv: string;
    databaseUrl: string;
    jwtSecret: string;
    frontendUrl?: string;
    adminNombre?: string;
    adminCorreo?: string;
    adminContrasena?: string;
}

if (!process.env.DATABASE_URL) {
    throw new Error('La variable de entorno DATABASE_URL es requerida.');
}

if (!process.env.JWT_SECRET) {
    throw new Error('La variable de entorno JWT_SECRET es requerida.');
}

const config: Config = {
    port: process.env.PORT ? parseInt(process.env.PORT, 10) : 3000,
    nodeEnv: process.env.NODE_ENV || 'development',
    databaseUrl: process.env.DATABASE_URL,
    jwtSecret: process.env.JWT_SECRET,
    frontendUrl: process.env.FRONTEND_URL,
    adminNombre: process.env.ADMIN_NOMBRE,
    adminCorreo: process.env.ADMIN_CORREO,
    adminContrasena: process.env.ADMIN_CONTRASENA,
};

export default config;