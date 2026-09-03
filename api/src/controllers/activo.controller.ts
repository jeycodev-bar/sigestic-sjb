// api/src/controllers/activo.controller.ts
import type { Request, Response, NextFunction } from 'express';
import { ActivoService } from '../services/activo.service.js';
import { AppError } from '../errors/AppError.js';
import type {
    FiltrosActivoDTO,
    CrearActivoDTO,
    ActualizarActivoDTO,
    RegistrarTrasladoDTO,
} from '../schemas/activo.schema.js';
import prisma from '../config/prisma.js';
import { extraerParamId } from '../utils/request.utils.js';

import type { CambiarEstadoActivoDTO } from '../schemas/activo.schema.js';

// ── Controlador ───────────────────────────────────────────────────────────────
export class ActivoController {

    // static async obtenerActivos(
    //     req: Request,
    //     res: Response,
    //     next: NextFunction
    // ): Promise<void> {
    //     try {
    //         // Los filtros vienen de req.validated.query — validados por Zod
    //         // req.query es readonly en Express 5 y no se puede sobreescribir
    //         const filtros = (req.validated?.['query'] ?? {}) as FiltrosActivoDTO;
    //         const resultado = await ActivoService.obtenerTodos(filtros);
    //         res.json({ success: true, ...resultado });
    //     } catch (error) {
    //         next(error);
    //     }
    // }
    static async obtenerActivos(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            // Los filtros vienen de req.validated.query (Validados por Zod)
            const filtros = (req.validated?.['query'] ?? {}) as FiltrosActivoDTO;

            const resultado = await ActivoService.obtenerTodos(filtros);

            // Estructura Envelope (Sobre) estandarizada: { success, data, meta }
            res.status(200).json({
                success: true,
                data: resultado.data, // Datos crudos en snake_case para el frontend
                meta: {
                    pagination: resultado.pagination,
                }
            });
        } catch (error) {
            next(error);
        }
    }

    static async obtenerActivoPorId(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            const activo = await ActivoService.obtenerPorId(id);
            res.json({ success: true, data: activo });
        } catch (error) {
            next(error);
        }
    }

    static async crearActivo(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const nuevoActivo = await ActivoService.crear(req.body as CrearActivoDTO);
            res.status(201).json({
                success: true,
                data: nuevoActivo,
                message: 'Activo registrado exitosamente',
            });
        } catch (error) {
            next(error);
        }
    }

    static async actualizarActivo(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            const activoActualizado = await ActivoService.actualizar(
                id,
                req.body as ActualizarActivoDTO
            );
            res.json({ success: true, data: activoActualizado });
        } catch (error) {
            next(error);
        }
    }

    static async registrarTraslado(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            // req.usuario está garantizado por AuthMiddleware.verifyToken
            // que corre antes de este controlador en la definición de rutas
            const usuarioId = req.usuario!.id;

            const resultado = await ActivoService.registrarTraslado(
                id,
                req.body as RegistrarTrasladoDTO,
                usuarioId
            );
            res.json({
                success: true,
                data: resultado,
                message: 'Traslado registrado correctamente',
            });
        } catch (error) {
            next(error);
        }
    }

    static async obtenerEstadisticas(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const stats = await ActivoService.obtenerEstadisticas();
            res.json({ success: true, data: stats });
        } catch (error) {
            next(error);
        }
    }

    static async obtenerCategorias(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const categorias = await ActivoService.obtenerCategorias();
            res.json({ success: true, data: categorias });
        } catch (error) {
            next(error);
        }
    }



    // Agrega al ActivoController existente:
    // static async asignarUsuario(
    //     req: Request,
    //     res: Response,
    //     next: NextFunction
    // ): Promise<void> {
    //     try {
    //         const id = extraerParamId(req.params, 'id', next);
    //         if (id === null) return;

    //         const { usuario_id } = req.body as { usuario_id: string | null };

    //         // usuario_id puede ser null (desasignar) o un UUID (asignar)
    //         if (usuario_id !== null && typeof usuario_id !== 'string') {
    //             next(new AppError('usuario_id debe ser un UUID o null', 400));
    //             return;
    //         }

    //         const activo = await ActivoService.asignarUsuario(id, usuario_id);
    //         res.json({
    //             success: true,
    //             data: activo,
    //             message: usuario_id
    //                 ? 'Usuario asignado correctamente'
    //                 : 'Asignación removida correctamente',
    //         });
    //     } catch (error) {
    //         next(error);
    //     }
    // }
    static async asignarUsuario(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            const { usuario_id } = req.body as { usuario_id: string | null };

            if (usuario_id !== null && typeof usuario_id !== 'string') {
                next(new AppError('usuario_id debe ser un UUID o null', 400));
                return;
            }

            const resultado = await ActivoService.asignarUsuario(id, usuario_id);

            res.json({
                success: true,
                data: resultado.activo,
                advertencia: resultado.advertencia,
                message: usuario_id
                    ? 'Usuario asignado correctamente'
                    : 'Asignación removida correctamente',
            });
        } catch (error) {
            next(error);
        }
    }

    static async obtenerUsuariosPorArea(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            // Verificamos que el activo existe y obtenemos su area_id
            const activo = await prisma.activo.findUnique({
                where: { id },
                select: { area_id: true },
            });
            if (!activo) {
                next(new AppError('Activo no encontrado', 404));
                return;
            }

            const usuarios = await ActivoService.obtenerUsuariosPorArea(activo.area_id);
            res.json({ success: true, data: usuarios });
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

            const activo = await ActivoService.cambiarEstado(
                id,
                req.body as CambiarEstadoActivoDTO,
                req.usuario!.rol
            );

            res.json({
                success: true,
                data: activo,
                message: `Estado actualizado a ${activo.estado}`,
            });
        } catch (error) {
            next(error);
        }
    }

    //Métodos de imagen---------------------------|
    static async subirImagen(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            if (!req.file) {
                next(new AppError('No se recibió ningún archivo', 400));
                return;
            }

            const resultado = await ActivoService.subirImagen(id, req.file.path);
            res.json({
                success: true,
                data: resultado,
                message: 'Imagen actualizada correctamente',
            });
        } catch (error) { next(error); }
    }

    static async eliminarImagen(
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            await ActivoService.eliminarImagen(id);
            res.json({ success: true, message: 'Imagen eliminada correctamente' });
        } catch (error) { next(error); }
    }
}