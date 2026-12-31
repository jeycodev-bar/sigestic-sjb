// api/src/modules/configuracion/servicio.controller.ts
import type { Request, Response, NextFunction } from 'express';
import { extraerParamId } from '#shared/utils/request.utils.js';
import { ServicioService } from './servicio.service.js';
import type { ActualizarServicioDTO, CrearServicioDTO } from './configuracion.schema.js';

export class ServicioController {
    static async obtenerTodos(_req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            res.json({ success: true, data: await ServicioService.obtenerTodos() });
        } catch (error) { next(error); }
    }

    static async crear(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const servicio = await ServicioService.crear(req.body as CrearServicioDTO);
            res.status(201).json({ success: true, data: servicio, message: 'Servicio creado' });
        } catch (error) { next(error); }
    }

    static async actualizar(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;
            const servicio = await ServicioService.actualizar(id, req.body as ActualizarServicioDTO);
            res.json({ success: true, data: servicio });
        } catch (error) { next(error); }
    }

    static async cambiarEstado(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;
            const { activo } = req.body as { activo: boolean };
            const servicio = await ServicioService.cambiarEstado(id, activo);
            res.json({ success: true, data: servicio });
        } catch (error) { next(error); }
    }
}
