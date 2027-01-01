// api/src/modules/usuario/usuario.controller.ts
import type { Request, Response, NextFunction } from 'express';
import { UsuarioService } from './usuario.service.js';
import { ValidationError } from '#shared/errors/index.js';
import { extraerParamId, usuarioAutenticado } from '#shared/utils/request.utils.js';
import type {
    FiltrosUsuarioDTO,
    CrearUsuarioDTO,
    ActualizarUsuarioDTO,
} from './usuario.schema.js';

export class UsuarioController {

    /**
     * Maneja la petición HTTP para el listado de usuarios.
     */
    static async obtenerUsuarios(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const filtros = (req.validated?.query ?? {}) as FiltrosUsuarioDTO;

            const resultado = await UsuarioService.obtenerTodos(filtros);

            res.status(200).json({
                success: true,
                data: resultado.data,
                meta: { pagination: resultado.pagination },
            });
        } catch (error) {
            next(error);
        }
    }

    static async obtenerTecnicos(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const tecnicos = await UsuarioService.obtenerTecnicosActivos();
            res.json({ success: true, data: tecnicos });
        } catch (error) {
            next(error);
        }
    }

    static async obtenerPorId(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            const usuario = await UsuarioService.obtenerPorId(id);
            res.json({ success: true, data: usuario });
        } catch (error) {
            next(error);
        }
    }

    static async crearUsuario(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const nuevoUsuario = await UsuarioService.crear(req.body as CrearUsuarioDTO);
            res.status(201).json({
                success: true,
                data: nuevoUsuario,
                message: 'Usuario registrado exitosamente',
            });
        } catch (error) {
            next(error);
        }
    }

    static async actualizarUsuario(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            const resultado = await UsuarioService.actualizar(
                id,
                req.body as ActualizarUsuarioDTO
            );

            res.json({
                success: true,
                data: resultado.usuario,
                // La advertencia llega al frontend para mostrar un aviso al admin
                advertencia: resultado.advertencia,
                activosAfectados: resultado.activosAfectados,
            });
        } catch (error) {
            next(error);
        }
    }

    static async cambiarEstado(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            const { activo } = req.body as { activo: boolean };

            if (typeof activo !== 'boolean') {
                next(new ValidationError('El campo activo debe ser boolean'));
                return;
            }

            // const actualizado = await UsuarioService.cambiarEstado(id, activo, req.usuario!.id);
            const actualizado = await UsuarioService.cambiarEstado(id, activo, usuarioAutenticado(req).id);
            res.json({ success: true, data: actualizado });
        } catch (error) {
            next(error);
        }
    }

    static async obtenerParaAsignar(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const usuarios = await UsuarioService.obtenerTodosParaSelector();
            res.json({ success: true, data: usuarios });
        } catch (error) {
            next(error);
        }
    }

    static async restablecerPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;
            const { password } = req.body as { password: string };
            await UsuarioService.restablecerPassword(id, password, usuarioAutenticado(req).id);
            res.json({ success: true, message: 'Contraseña restablecida' });
        } catch (error) {
            next(error);
        }
    }
}