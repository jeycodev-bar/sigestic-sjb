// api/src/controllers/notificacion.controller.ts
import type { Request, Response, NextFunction } from 'express';
import { getPaginationParams, buildPaginatedResponse } from '../utils/pagination.util.js';
import prisma from '../config/prisma.js';

export const obtenerMisNotificaciones = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const usuarioId = req.usuario!.id;

        // 1. Obtenemos parámetros seguros
        const { skip, take, page, limit } = getPaginationParams(
            Number(req.query['page']),
            Number(req.query['limit'])
        );

        // 2. Ejecutamos las consultas concurrentemente
        const [notificacionesRaw, totalNotificaciones, noLeidas] = await Promise.all([
            prisma.notificacion.findMany({
                where: { destinatario_id: usuarioId },
                orderBy: { fecha_creacion: 'desc' },
                skip,
                take,
            }),
            prisma.notificacion.count({
                where: { destinatario_id: usuarioId },
            }),
            prisma.notificacion.count({
                where: { destinatario_id: usuarioId, leida: false },
            }),
        ]);

        // 3. EL SECRETO ENTERPRISE: Mapeo explícito al DTO del contrato (PayloadNotificacion)
        const notificacionesMapeadas = notificacionesRaw.map((n) => ({
            id: n.id,
            tipo: n.tipo,
            titulo: n.titulo,
            mensaje: n.mensaje,
            ticketId: n.ticket_id, // Unificamos el caso conflictivo
            mantenimientoId: n.mantenimiento_id,   // ← NUEVO
            timestamp: n.fecha_creacion.toISOString(), // Serializamos la fecha como string ISO
            leida: n.leida,
        }));

        // 4. Construimos la respuesta estandarizada usando los datos mapeados
        const resultadoPaginado = buildPaginatedResponse(
            notificacionesMapeadas,
            totalNotificaciones,
            page,
            limit
        );

        // 5. Enviamos el contrato limpio
        res.status(200).json({
            success: true,
            data: resultadoPaginado.data,
            meta: {
                pagination: resultadoPaginado.pagination,
                noLeidas,
            },
        });
    } catch (error) {
        next(error);
    }
};

export const marcarComoLeida = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const id = req.params['id'] as string;
        const usuarioId = req.usuario!.id;

        const resultado = await prisma.notificacion.updateMany({
            where: {
                id,
                destinatario_id: usuarioId,
                leida: false,
            },
            data: {
                leida: true,
                fecha_lectura: new Date(),
            },
        });

        if (resultado.count === 0) {
            res.status(404).json({
                success: false,
                message: 'Notificación no encontrada o ya leída',
            });
            return;
        }

        res.status(200).json({
            success: true,
            message: 'Notificación marcada como leída',
        });
    } catch (error) {
        next(error);
    }
};

export const marcarTodasComoLeidas = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    try {
        const usuarioId = req.usuario!.id;

        await prisma.notificacion.updateMany({
            where: { destinatario_id: usuarioId, leida: false },
            data: { leida: true, fecha_lectura: new Date() },
        });

        res.status(200).json({
            success: true,
            message: 'Todas las notificaciones marcadas como leídas',
        });
    } catch (error) {
        next(error);
    }
};