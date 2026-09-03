// api/src/controllers/mantenimiento.controller.ts
import type { Request, Response, NextFunction } from 'express';
import { MantenimientoService } from '../services/mantenimiento.service.js';
import { AppError } from '../errors/AppError.js';
import type {
    CrearMantenimientoDTO,
    ActualizarMantenimientoDTO,
    CambiarEstadoDTO,
    FiltrosMantenimientoDTO,
} from '../schemas/mantenimiento.schema.js';
import { extraerParamId } from '../utils/request.utils.js';

export class MantenimientoController {

    // static async obtenerMantenimientos(
    //     req: Request,
    //     res: Response,
    //     next: NextFunction
    // ): Promise<void> {
    //     try {
    //         const filtros = (req.validated?.['query'] ?? {}) as FiltrosMantenimientoDTO;
    //         const resultado = await MantenimientoService.obtenerTodos(filtros);
    //         res.json({ success: true, ...resultado });
    //     } catch (error) {
    //         next(error);
    //     }
    // }
    /**
     * Maneja la petición HTTP para listar mantenimientos.
     */
    static async obtenerMantenimientos(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            // Extraemos la query ya sanitizada y validada por nuestro middleware de Zod
            const filtros = (req.validated?.['query'] ?? {}) as FiltrosMantenimientoDTO;

            // Delegamos toda la lógica y paginación al servicio
            const resultado = await MantenimientoService.obtenerTodos(filtros);

            // Respondemos con el contrato Envelope estándar para el Frontend
            res.status(200).json({
                success: true,
                data: resultado.data,
                meta: {
                    pagination: resultado.pagination,
                }
            });
        } catch (error) {
            next(error);
        }
    }

    static async obtenerPorId(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            const mantenimiento = await MantenimientoService.obtenerPorId(id);
            res.json({ success: true, data: mantenimiento });
        } catch (error) {
            next(error);
        }
    }

    static async obtenerProximos(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            // Días de vista configurable por query param, default 7
            const dias = req.query['dias'] !== undefined
                ? Number(req.query['dias'])
                : 7;

            if (isNaN(dias) || dias < 1 || dias > 90) {
                next(new AppError('El parámetro dias debe estar entre 1 y 90', 400));
                return;
            }

            const proximos = await MantenimientoService.obtenerProximos(dias);
            res.json({ success: true, data: proximos });
        } catch (error) {
            next(error);
        }
    }

    static async crearMantenimiento(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const nuevoMantenimiento = await MantenimientoService.crear(
                req.body as CrearMantenimientoDTO
            );
            res.status(201).json({
                success: true,
                data: nuevoMantenimiento,
                message: 'Mantenimiento programado exitosamente',
            });
        } catch (error) {
            next(error);
        }
    }

    static async actualizarMantenimiento(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            const actualizado = await MantenimientoService.actualizar(
                id,
                req.body as ActualizarMantenimientoDTO
            );
            res.json({ success: true, data: actualizado });
        } catch (error) {
            next(error);
        }
    }

    static async cambiarEstado(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            const actualizado = await MantenimientoService.cambiarEstado(
                id,
                req.body as CambiarEstadoDTO
            );
            res.json({
                success: true,
                data: actualizado,
                message: `Mantenimiento actualizado a ${actualizado.estado}`,
            });
        } catch (error) {
            next(error);
        }
    }
}