// api/src/modules/catalogo/catalogo.controller.ts
import type { Request, Response, NextFunction } from 'express';
import { CatalogoService } from './catalogo.service.js';

export class CatalogoController {
    static async obtenerAreas(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const areas = await CatalogoService.obtenerAreas();
            res.json({ success: true, data: areas });
        } catch (error) {
            next(error);
        }
    }

    static async obtenerCategoriasProblema(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const categorias = await CatalogoService.obtenerCategoriasProblema();
            res.json({ success: true, data: categorias });
        } catch (error) {
            next(error);
        }
    }

    static async obtenerServicios(_req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            res.json({ success: true, data: await CatalogoService.obtenerServicios() });
        } catch (error) {
            next(error);
        }
    }

    static async obtenerActivosMiArea(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const area_id = req.usuario?.area_id;
            if (!area_id) {
                res.json({ success: true, data: [] });
                return;
            }
            const activos = await CatalogoService.obtenerActivosPorArea(area_id);
            res.json({ success: true, data: activos });
        } catch (error) {
            next(error);
        }
    }

    static async obtenerActivosParaSelector(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const activos = await CatalogoService.obtenerActivosOperativosParaSelector();
            res.json({ success: true, data: activos });
        } catch (error) {
            next(error);
        }
    }
}