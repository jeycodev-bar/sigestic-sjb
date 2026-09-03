import { DashboardService } from '../services/dashboard.service.js';
export class DashboardController {
    static async getStats(req, res, next) {
        try {
            // El servicio filtra los datos según el rol — el controlador
            // solo extrae la identidad del usuario autenticado
            const stats = await DashboardService.getStats(req.usuario.id, req.usuario.rol);
            res.status(200).json({ success: true, data: stats });
        }
        catch (error) {
            next(error);
        }
    }
}
