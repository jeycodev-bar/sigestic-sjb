import { CatalogoService } from '../services/catalogo.service.js';
// import { extraerParamId } from '../utils/request.utils.js';
export class CatalogoController {
    static async obtenerAreas(req, res) {
        try {
            const areas = await CatalogoService.obtenerAreas();
            res.json({ success: true, data: areas });
        }
        catch (error) {
            res.status(500).json({ success: false, error: 'Error al obtener áreas' });
        }
    }
    static async obtenerCategoriasProblema(req, res) {
        try {
            const categorias = await CatalogoService.obtenerCategoriasProblema();
            res.json({ success: true, data: categorias });
        }
        catch (error) {
            res.status(500).json({ success: false, error: 'Error al obtener categorías' });
        }
    }
    static async obtenerActivosMiArea(req, res) {
        try {
            const area_id = req.usuario?.area_id;
            if (!area_id) {
                res.json({ success: true, data: [] });
                return;
            }
            const activos = await CatalogoService.obtenerActivosPorArea(area_id);
            res.json({ success: true, data: activos });
        }
        catch (error) {
            res.status(500).json({ success: false, error: 'Error al obtener los equipos del área' });
        }
    }
    static async obtenerActivosParaSelector(req, res, next) {
        try {
            const activos = await CatalogoService.obtenerActivosOperativosParaSelector();
            res.json({ success: true, data: activos });
        }
        catch (error) {
            next(error);
        }
    }
}
