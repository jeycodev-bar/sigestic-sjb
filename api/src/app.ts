// api/src/app.ts
import express from 'express';
import type { Application, Request, Response, NextFunction } from 'express';
import cors from 'cors';

import { errorHandler } from './middlewares/errorHandler.middleware.js';
import activoRoutes from './routes/activo.routes.js';

import dashboardRoutes from './routes/dashboard.routes.js';
import authRoutes from './routes/auth.routes.js';
import ticketRoutes from './routes/ticket.routes.js';
import catalogoRoutes from './routes/catalogo.routes.js'; // <-- NUEVA LÍNEA
import mantenimientoRoutes from './routes/mantenimiento.routes.js';
import usuarioRoutes from './routes/usuario.routes.js';
import configuracionRoutes from './routes/configuracion.routes.js';
import reporteRoutes from './routes/reporte.routes.js';
import notificacionRoutes from './routes/notificacion.routes.js';

const app: Application = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static('uploads'));

app.get('/api/v1/health', (req: Request, res: Response) => {
    res.status(200).json({
        success: true,
        message: 'API de SIGETIC funcionando correctamente',
        timestamp: new Date().toISOString()
    });
});

// Rutas principales
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/usuarios', usuarioRoutes);
app.use('/api/v1/tickets', ticketRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/activos', activoRoutes);
app.use('/api/v1/catalogos', catalogoRoutes); // <-- NUEVA LÍNEA
app.use('/api/v1/mantenimientos', mantenimientoRoutes);
app.use('/api/v1/configuracion', configuracionRoutes);
app.use('/api/v1/reportes', reporteRoutes);

app.use('/api/v1/notificaciones', notificacionRoutes);

// El errorHandler SIEMPRE va al final, después de todas las rutas
app.use(errorHandler);

// Manejo de 404
app.use((req: Request, res: Response) => {
    res.status(404).json({
        success: false,
        error: `La ruta ${req.originalUrl} no existe en el servidor`
    });
});

// Manejo de Errores Global (500)
app.use((err: Error, req: Request, res: Response, next: NextFunction) => {
    console.error(err.stack);
    res.status(500).json({
        success: false,
        error: 'Error interno del servidor'
    });
});

export default app;