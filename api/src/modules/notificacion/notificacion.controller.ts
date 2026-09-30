// api/src/modules/notificacion/notificacion.controller.ts
import type { Request, Response, NextFunction } from 'express';
import { NotificacionService } from './notificacion.service.js';
import { buildPaginatedResponse } from '#shared/utils/pagination.util.js';
import { getPaginationParams } from '#shared/utils/pagination.util.js';
import { usuarioAutenticado } from '#shared/utils/request.utils.js';

export class NotificacionController {

    static async obtenerMisNotificaciones(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            // const usuarioId = req.usuario!.id;
            const usuarioId = usuarioAutenticado(req).id;
            const { page, limit } = getPaginationParams(
                Number(req.query.page),
                Number(req.query.limit)
            );

            const { notificaciones, total, noLeidas } =
                await NotificacionService.obtenerMisNotificaciones(usuarioId, page, limit);

            const resultadoPaginado = buildPaginatedResponse(notificaciones, total, page, limit);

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
    }

    static async marcarComoLeida(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const id = req.params.id as string;
            // const usuarioId = req.usuario!.id;
            const usuarioId = usuarioAutenticado(req).id;

            await NotificacionService.marcarComoLeida(id, usuarioId);

            res.status(200).json({
                success: true,
                message: 'Notificación marcada como leída',
            });
        } catch (error) {
            next(error);
        }
    }

    static async marcarTodasComoLeidas(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            // const usuarioId = req.usuario!.id;
            const usuarioId = usuarioAutenticado(req).id;

            await NotificacionService.marcarTodasComoLeidas(usuarioId);

            res.status(200).json({
                success: true,
                message: 'Todas las notificaciones marcadas como leídas',
            });
        } catch (error) {
            next(error);
        }
    }
}