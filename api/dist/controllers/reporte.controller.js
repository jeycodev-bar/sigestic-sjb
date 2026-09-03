import { ReporteService } from '../services/reporte.service.js';
export class ReporteController {
    static async getTickets(req, res, next) {
        try {
            const resultado = await ReporteService.getReporteTickets(req.validated?.['query'], req.usuario.nombre ?? 'Sistema');
            res.json({ success: true, data: resultado });
        }
        catch (error) {
            next(error);
        }
    }
    static async getInventario(req, res, next) {
        try {
            const resultado = await ReporteService.getReporteInventario(req.validated?.['query'], req.usuario.nombre ?? 'Sistema');
            res.json({ success: true, data: resultado });
        }
        catch (error) {
            next(error);
        }
    }
    static async getMantenimientos(req, res, next) {
        try {
            const resultado = await ReporteService.getReporteMantenimientos(req.validated?.['query'], req.usuario.nombre ?? 'Sistema');
            res.json({ success: true, data: resultado });
        }
        catch (error) {
            next(error);
        }
    }
    static async getTecnicos(req, res, next) {
        try {
            const resultado = await ReporteService.getReporteTecnicos(req.validated?.['query'], req.usuario.nombre ?? 'Sistema');
            res.json({ success: true, data: resultado });
        }
        catch (error) {
            next(error);
        }
    }
}
