// api/src/modules/configuracion/configuracion.controller.ts
import type { Request, Response, NextFunction } from 'express';
import { ConfiguracionService } from './configuracion.service.js';
import { ValidationError } from '#shared/errors/index.js';
import { extraerParamId } from '#shared/utils/request.utils.js';
import type {
    CrearAreaDTO,
    ActualizarAreaDTO,
    CrearCategoriaActivoDTO,
    ActualizarCategoriaActivoDTO,
    CrearCategoriaProblemaDTO,
    ActualizarCategoriaProblemaDTO,
} from './configuracion.schema.js';

export class ConfiguracionController {

    // ── Áreas ─────────────────────────────────────────────────────────────────

    static async obtenerAreas(
        req: Request, res: Response, next: NextFunction
    ): Promise<void> {
        try {
            const areas = await ConfiguracionService.obtenerAreas();
            res.json({ success: true, data: areas });
        } catch (error) { next(error); }
    }

    static async obtenerAreaPorId(
        req: Request, res: Response, next: NextFunction
    ): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;
            const area = await ConfiguracionService.obtenerAreaPorId(id);
            res.json({ success: true, data: area });
        } catch (error) { next(error); }
    }

    static async crearArea(
        req: Request, res: Response, next: NextFunction
    ): Promise<void> {
        try {
            const area = await ConfiguracionService.crearArea(req.body as CrearAreaDTO);
            res.status(201).json({
                success: true,
                data: area,
                message: 'Área creada exitosamente',
            });
        } catch (error) { next(error); }
    }

    static async actualizarArea(
        req: Request, res: Response, next: NextFunction
    ): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;
            const area = await ConfiguracionService.actualizarArea(
                id, req.body as ActualizarAreaDTO
            );
            res.json({ success: true, data: area });
        } catch (error) { next(error); }
    }

    static async cambiarEstadoArea(
        req: Request, res: Response, next: NextFunction
    ): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            const { activo } = req.body as { activo: boolean };
            if (typeof activo !== 'boolean') {
                next(new ValidationError('El campo activo debe ser boolean'));
                return;
            }

            const area = await ConfiguracionService.cambiarEstadoArea(id, activo);
            res.json({ success: true, data: area });
        } catch (error) { next(error); }
    }

    // ── Categorías de activos ─────────────────────────────────────────────────

    static async obtenerCategoriasActivo(
        req: Request, res: Response, next: NextFunction
    ): Promise<void> {
        try {
            const cats = await ConfiguracionService.obtenerCategoriasActivo();
            res.json({ success: true, data: cats });
        } catch (error) { next(error); }
    }

    static async crearCategoriaActivo(
        req: Request, res: Response, next: NextFunction
    ): Promise<void> {
        try {
            const cat = await ConfiguracionService.crearCategoriaActivo(
                req.body as CrearCategoriaActivoDTO
            );
            res.status(201).json({
                success: true,
                data: cat,
                message: 'Categoría creada exitosamente',
            });
        } catch (error) { next(error); }
    }

    static async actualizarCategoriaActivo(
        req: Request, res: Response, next: NextFunction
    ): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;
            const cat = await ConfiguracionService.actualizarCategoriaActivo(
                id, req.body as ActualizarCategoriaActivoDTO
            );
            res.json({ success: true, data: cat });
        } catch (error) { next(error); }
    }

    static async cambiarEstadoCategoriaActivo(
        req: Request, res: Response, next: NextFunction
    ): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            const { activo } = req.body as { activo: boolean };
            if (typeof activo !== 'boolean') {
                next(new ValidationError('El campo activo debe ser boolean'));
                return;
            }

            const cat = await ConfiguracionService.cambiarEstadoCategoriaActivo(id, activo);
            res.json({ success: true, data: cat });
        } catch (error) { next(error); }
    }

    // ── Categorías de problemas ───────────────────────────────────────────────

    static async obtenerCategoriasProblema(
        req: Request, res: Response, next: NextFunction
    ): Promise<void> {
        try {
            const cats = await ConfiguracionService.obtenerCategoriasProblema();
            res.json({ success: true, data: cats });
        } catch (error) { next(error); }
    }

    static async crearCategoriaProblema(
        req: Request, res: Response, next: NextFunction
    ): Promise<void> {
        try {
            const cat = await ConfiguracionService.crearCategoriaProblema(
                req.body as CrearCategoriaProblemaDTO
            );
            res.status(201).json({
                success: true,
                data: cat,
                message: 'Categoría de problema creada exitosamente',
            });
        } catch (error) { next(error); }
    }

    static async actualizarCategoriaProblema(
        req: Request, res: Response, next: NextFunction
    ): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;
            const cat = await ConfiguracionService.actualizarCategoriaProblema(
                id, req.body as ActualizarCategoriaProblemaDTO
            );
            res.json({ success: true, data: cat });
        } catch (error) { next(error); }
    }

    static async cambiarEstadoCategoriaProblema(
        req: Request, res: Response, next: NextFunction
    ): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            const { activo } = req.body as { activo: boolean };
            if (typeof activo !== 'boolean') {
                next(new ValidationError('El campo activo debe ser boolean'));
                return;
            }

            const cat = await ConfiguracionService.cambiarEstadoCategoriaProblema(
                id, activo
            );
            res.json({ success: true, data: cat });
        } catch (error) { next(error); }
    }
}