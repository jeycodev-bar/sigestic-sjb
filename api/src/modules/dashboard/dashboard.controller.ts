// api/src/modules/dashboard/dashboard.controller.ts
import type { Request, Response, NextFunction } from 'express';
import { DashboardService } from './dashboard.service.js';
import { usuarioAutenticado } from '#shared/utils/request.utils.js';

export class DashboardController {
    static async getStats(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const usuario = usuarioAutenticado(req);
            // El servicio filtra los datos según el rol — el controlador
            // solo extrae la identidad del usuario autenticado
            const stats = await DashboardService.getStats(
                // req.usuario!.id,
                // req.usuario!.rol
                usuario.id,
                usuario.rol
            );
            res.status(200).json({ success: true, data: stats });
        } catch (error) {
            next(error);
        }
    }
}