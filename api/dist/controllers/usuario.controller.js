import { UsuarioService } from '../services/usuario.service.js';
import { AppError } from '../errors/AppError.js';
import { extraerParamId } from '../utils/request.utils.js';
export class UsuarioController {
    // static async obtenerUsuarios(
    //     req: Request,
    //     res: Response,
    //     next: NextFunction
    // ): Promise<void> {
    //     try {
    //         const filtros = (req.validated?.['query'] ?? {}) as FiltrosUsuarioDTO;
    //         const resultado = await UsuarioService.obtenerTodos(filtros);
    //         res.json({ success: true, ...resultado });
    //     } catch (error) {
    //         next(error);
    //     }
    // }
    /**
     * Maneja la petición HTTP para el listado de usuarios.
     */
    static async obtenerUsuarios(req, res, next) {
        try {
            // Extraemos los filtros validados por nuestro middleware (Zod)
            const filtros = (req.validated?.['query'] ?? {});
            // Invocamos al servicio de dominio
            const resultado = await UsuarioService.obtenerTodos(filtros);
            // Adaptando la salida al Envelope Pattern { success, data, meta: { pagination } }
            res.status(200).json({
                success: true,
                data: resultado.data,
                meta: {
                    pagination: resultado.pagination,
                }
            });
        }
        catch (error) {
            next(error);
        }
    }
    static async obtenerTecnicos(req, res, next) {
        try {
            const tecnicos = await UsuarioService.obtenerTecnicosActivos();
            res.json({ success: true, data: tecnicos });
        }
        catch (error) {
            next(error);
        }
    }
    static async obtenerPorId(req, res, next) {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null)
                return;
            const usuario = await UsuarioService.obtenerPorId(id);
            res.json({ success: true, data: usuario });
        }
        catch (error) {
            next(error);
        }
    }
    static async crearUsuario(req, res, next) {
        try {
            const nuevoUsuario = await UsuarioService.crear(req.body);
            res.status(201).json({
                success: true,
                data: nuevoUsuario,
                message: 'Usuario registrado exitosamente',
            });
        }
        catch (error) {
            next(error);
        }
    }
    static async actualizarUsuario(req, res, next) {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null)
                return;
            const resultado = await UsuarioService.actualizar(id, req.body);
            res.json({
                success: true,
                data: resultado.usuario,
                // La advertencia llega al frontend para mostrar un aviso al admin
                advertencia: resultado.advertencia,
                activosAfectados: resultado.activosAfectados,
            });
        }
        catch (error) {
            next(error);
        }
    }
    static async cambiarEstado(req, res, next) {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null)
                return;
            const { activo } = req.body;
            if (typeof activo !== 'boolean') {
                next(new AppError('El campo activo debe ser boolean', 400));
                return;
            }
            // Prevenir que el admin se desactive a sí mismo
            if (req.usuario.id === id && activo === false) {
                next(new AppError('No puedes desactivar tu propia cuenta', 422));
                return;
            }
            const actualizado = await UsuarioService.cambiarEstado(id, activo);
            res.json({ success: true, data: actualizado });
        }
        catch (error) {
            next(error);
        }
    }
    static async obtenerParaAsignar(req, res, next) {
        try {
            const usuarios = await UsuarioService.obtenerTodosParaSelector();
            res.json({ success: true, data: usuarios });
        }
        catch (error) {
            next(error);
        }
    }
}
