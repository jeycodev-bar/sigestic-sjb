// api/src/controllers/catalogo.controller.ts
import type { Request, Response, NextFunction } from 'express';
import { CatalogoService } from '../services/catalogo.service.js';
// import { extraerParamId } from '../utils/request.utils.js';

export class CatalogoController {
    static async obtenerAreas(req: Request, res: Response) {
        try {
            const areas = await CatalogoService.obtenerAreas();
            res.json({ success: true, data: areas });
        } catch (error: any) {
            res.status(500).json({ success: false, error: 'Error al obtener áreas' });
        }
    }

    static async obtenerCategoriasProblema(req: Request, res: Response) {
        try {
            const categorias = await CatalogoService.obtenerCategoriasProblema();
            res.json({ success: true, data: categorias });
        } catch (error: any) {
            res.status(500).json({ success: false, error: 'Error al obtener categorías' });
        }
    }

    static async obtenerActivosMiArea(req: Request, res: Response): Promise<void> {
        try {
            const area_id = req.usuario?.area_id;

            if (!area_id) {
                res.json({ success: true, data: [] });
                return;
            }

            const activos = await CatalogoService.obtenerActivosPorArea(area_id);
            res.json({ success: true, data: activos });
        } catch (error: any) {
            res.status(500).json({ success: false, error: 'Error al obtener los equipos del área' });
        }
    }

    static async obtenerActivosParaSelector(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const activos = await CatalogoService.obtenerActivosOperativosParaSelector();
            res.json({ success: true, data: activos });
        } catch (error) {
            next(error);
        }
    }
}