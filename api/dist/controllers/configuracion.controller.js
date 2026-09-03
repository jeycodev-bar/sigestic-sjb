import { ConfiguracionService } from '../services/configuracion.service.js';
import { AppError } from '../errors/AppError.js';
import { extraerParamId } from '../utils/request.utils.js';
export class ConfiguracionController {
    // ── Áreas ─────────────────────────────────────────────────────────────────
    static async obtenerAreas(req, res, next) {
        try {
            const areas = await ConfiguracionService.obtenerAreas();
            res.json({ success: true, data: areas });
        }
        catch (error) {
            next(error);
        }
    }
    static async obtenerAreaPorId(req, res, next) {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null)
                return;
            const area = await ConfiguracionService.obtenerAreaPorId(id);
            res.json({ success: true, data: area });
        }
        catch (error) {
            next(error);
        }
    }
    static async crearArea(req, res, next) {
        try {
            const area = await ConfiguracionService.crearArea(req.body);
            res.status(201).json({
                success: true,
                data: area,
                message: 'Área creada exitosamente',
            });
        }
        catch (error) {
            next(error);
        }
    }
    static async actualizarArea(req, res, next) {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null)
                return;
            const area = await ConfiguracionService.actualizarArea(id, req.body);
            res.json({ success: true, data: area });
        }
        catch (error) {
            next(error);
        }
    }
    static async cambiarEstadoArea(req, res, next) {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null)
                return;
            const { activo } = req.body;
            if (typeof activo !== 'boolean') {
                next(new AppError('El campo activo debe ser boolean', 400));
                return;
            }
            const area = await ConfiguracionService.cambiarEstadoArea(id, activo);
            res.json({ success: true, data: area });
        }
        catch (error) {
            next(error);
        }
    }
    // ── Categorías de activos ─────────────────────────────────────────────────
    static async obtenerCategoriasActivo(req, res, next) {
        try {
            const cats = await ConfiguracionService.obtenerCategoriasActivo();
            res.json({ success: true, data: cats });
        }
        catch (error) {
            next(error);
        }
    }
    static async crearCategoriaActivo(req, res, next) {
        try {
            const cat = await ConfiguracionService.crearCategoriaActivo(req.body);
            res.status(201).json({
                success: true,
                data: cat,
                message: 'Categoría creada exitosamente',
            });
        }
        catch (error) {
            next(error);
        }
    }
    static async actualizarCategoriaActivo(req, res, next) {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null)
                return;
            const cat = await ConfiguracionService.actualizarCategoriaActivo(id, req.body);
            res.json({ success: true, data: cat });
        }
        catch (error) {
            next(error);
        }
    }
    static async cambiarEstadoCategoriaActivo(req, res, next) {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null)
                return;
            const { activo } = req.body;
            if (typeof activo !== 'boolean') {
                next(new AppError('El campo activo debe ser boolean', 400));
                return;
            }
            const cat = await ConfiguracionService.cambiarEstadoCategoriaActivo(id, activo);
            res.json({ success: true, data: cat });
        }
        catch (error) {
            next(error);
        }
    }
    // ── Categorías de problemas ───────────────────────────────────────────────
    static async obtenerCategoriasProblema(req, res, next) {
        try {
            const cats = await ConfiguracionService.obtenerCategoriasProblema();
            res.json({ success: true, data: cats });
        }
        catch (error) {
            next(error);
        }
    }
    static async crearCategoriaProblema(req, res, next) {
        try {
            const cat = await ConfiguracionService.crearCategoriaProblema(req.body);
            res.status(201).json({
                success: true,
                data: cat,
                message: 'Categoría de problema creada exitosamente',
            });
        }
        catch (error) {
            next(error);
        }
    }
    static async actualizarCategoriaProblema(req, res, next) {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null)
                return;
            const cat = await ConfiguracionService.actualizarCategoriaProblema(id, req.body);
            res.json({ success: true, data: cat });
        }
        catch (error) {
            next(error);
        }
    }
    static async cambiarEstadoCategoriaProblema(req, res, next) {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null)
                return;
            const { activo } = req.body;
            if (typeof activo !== 'boolean') {
                next(new AppError('El campo activo debe ser boolean', 400));
                return;
            }
            const cat = await ConfiguracionService.cambiarEstadoCategoriaProblema(id, activo);
            res.json({ success: true, data: cat });
        }
        catch (error) {
            next(error);
        }
    }
}
