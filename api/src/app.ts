// api/src/app.ts
import express from 'express';
import type { Application, Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { registrarPeticion } from '#shared/middlewares/peticion.middleware.js';
import { verificarDependencias } from '#shared/utils/salud.util.js';
import { env } from '#shared/config/env.js';
import { limitarPeticiones } from '#shared/middlewares/rateLimit.middleware.js';
import { exigirFirma, firmarRuta } from '#shared/utils/archivoFirmado.util.js';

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


// Número de proxies inversos delante de la API (0 = ninguno)
app.set('trust proxy', env.TRUST_PROXY);
app.use(registrarPeticion);

// Toda respuesta JSON entrega las imágenes con URL firmada
app.set('json replacer', (clave: string, valor: unknown) =>
    clave === 'imagen_url' && typeof valor === 'string' && valor.startsWith('/uploads/')
        ? firmarRuta(valor)
        : valor
);

// cross-origin: el frontend (otro origen) debe poder mostrar las imágenes
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: new URL(env.FRONTEND_URL).origin }));
app.use('/api', limitarPeticiones);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
// Los adjuntos solo salen por su endpoint autenticado
app.use('/uploads/adjuntos', (_req: Request, res: Response) => { res.status(404).end(); });
app.use('/uploads', exigirFirma, express.static('uploads'));

app.get('/api/v1/health', (req: Request, res: Response) => {
    res.status(200).json({
        success: true,
        message: 'API de SIGETIC funcionando correctamente',
        timestamp: new Date().toISOString()
    });
});

// Disponibilidad: ¿responden las dependencias?
app.get('/api/v1/health/ready', async (_req: Request, res: Response) => {
    const { listo, ...dependencias } = await verificarDependencias();
    res.status(listo ? 200 : 503).json({ success: listo, data: dependencias });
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