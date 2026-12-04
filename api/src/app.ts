// api/src/app.ts
import express from 'express';
import type { Application, Request, Response } from 'express';
import cors from 'cors';

import { errorHandler } from '#shared/middlewares/errorHandler.middleware.js';
import activoRoutes from '#modules/activo/activo.routes.js';
import dashboardRoutes from '#modules/dashboard/dashboard.routes.js';
import authRoutes from '#modules/auth/auth.routes.js';
import ticketRoutes from '#modules/ticket/ticket.routes.js';
import catalogoRoutes from '#modules/catalogo/catalogo.routes.js';
import mantenimientoRoutes from '#modules/mantenimiento/mantenimiento.routes.js';
import usuarioRoutes from '#modules/usuario/usuario.routes.js';
import configuracionRoutes from '#modules/configuracion/configuracion.routes.js';
import reporteRoutes from '#modules/reporte/reporte.routes.js';
import notificacionRoutes from '#modules/notificacion/notificacion.routes.js';

const app: Application = express();

// ==============================================================================================================
// Detalle importante para producción — trust proxy
// Si este backend corre detrás de un reverse proxy (nginx, un load balancer, o un servicio como Render/Railway
// que inyecta X-Forwarded-For), req.ip por defecto devuelve la IP del proxy, no la del cliente real —
// inutilizando el límite por IP (todos los intentos parecerían venir de la misma IP: la del proxy).
// Cuando se llegue a ese despliegue, en app.ts necesitaremos habilitar:
// app.set('trust proxy', 1); // o el número de saltos de proxy exactos
// No lo agregamos ahora porque en desarrollo local no aplica y hacerlo sin conocer la topología real del
// despliegue podría introducir un problema de spoofing de IP si se configura mal (trust proxy mal puesto
// permite que un cliente falsifique su IP vía el header X-Forwarded-For). Se deja anotado para cuando
// se defina el entorno de producción.
// ==============================================================================================================

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static('uploads'));

app.get('/api/v1/health', (req: Request, res: Response) => {
    res.status(200).json({
        success: true,
        message: 'API de SIGESTIC funcionando correctamente',
        timestamp: new Date().toISOString()
    });
});

// Rutas principales
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/usuarios', usuarioRoutes);
app.use('/api/v1/tickets', ticketRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/activos', activoRoutes);
app.use('/api/v1/catalogos', catalogoRoutes);
app.use('/api/v1/mantenimientos', mantenimientoRoutes);
app.use('/api/v1/configuracion', configuracionRoutes);
app.use('/api/v1/reportes', reporteRoutes);
app.use('/api/v1/notificaciones', notificacionRoutes);

// Manejo de 404 — cualquier request que no coincidió con ninguna ruta anterior
app.use((req: Request, res: Response) => {
    res.status(404).json({
        success: false,
        error: `La ruta ${req.originalUrl} no existe en el servidor`
    });
});

// El errorHandler SIEMPRE va al final — es el único middleware de error del
// pipeline. Cualquier segundo handler de error registrado después de este
// sería código muerto: errorHandler ya responde y nunca propaga next(),
// así que Express jamás llegaría a invocar un handler de error posterior.
app.use(errorHandler);

export default app;