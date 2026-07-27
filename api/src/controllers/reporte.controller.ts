// api/src/controllers/reporte.controller.ts
import type { Request, Response, NextFunction } from 'express';
import { ReporteService } from '../services/reporte.service.js';
import type {
    FiltrosReporteTickets,
    FiltrosReporteInventario,
    FiltrosReporteMantenimientos,
    FiltrosReporteTecnicos,
} from '../schemas/reporte.schema.js';

export class ReporteController {

    static async getTickets(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const resultado = await ReporteService.getReporteTickets(
                req.validated?.['query'] as unknown as FiltrosReporteTickets,
                req.usuario!.nombre ?? 'Sistema'
            );
            res.json({ success: true, data: resultado });
        } catch (error) { next(error); }
    }

    static async getInventario(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const resultado = await ReporteService.getReporteInventario(
                req.validated?.['query'] as unknown as FiltrosReporteInventario,
                req.usuario!.nombre ?? 'Sistema'
            );
            res.json({ success: true, data: resultado });
        } catch (error) { next(error); }
    }

    static async getMantenimientos(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const resultado = await ReporteService.getReporteMantenimientos(
                req.validated?.['query'] as unknown as FiltrosReporteMantenimientos,
                req.usuario!.nombre ?? 'Sistema'
            );
            res.json({ success: true, data: resultado });
        } catch (error) { next(error); }
    }

    static async getTecnicos(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const resultado = await ReporteService.getReporteTecnicos(
                req.validated?.['query'] as unknown as FiltrosReporteTecnicos,
                req.usuario!.nombre ?? 'Sistema'
            );
            res.json({ success: true, data: resultado });
        } catch (error) { next(error); }
    }
}