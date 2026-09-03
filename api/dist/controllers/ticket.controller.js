import { TicketService } from '../services/ticket.service.js';
import { extraerParamId } from '../utils/request.utils.js';
import { AppError } from '../errors/AppError.js';
import { Prioridad } from '../generated/prisma/index.js';
export class TicketController {
    static async obtenerTodosLosTickets(req, res, next) {
        try {
            const filtros = req.validated?.['query'];
            const resultado = await TicketService.obtenerTodosLosTickets(filtros, req.usuario.id, req.usuario.rol);
            // Retornamos directamente los datos nativos de Prisma sin modificar nombres de propiedades
            res.status(200).json({
                success: true,
                data: resultado.data,
                meta: {
                    pagination: resultado.pagination,
                },
            });
        }
        catch (error) {
            next(error);
        }
    }
    static async obtenerTicketPorId(req, res, next) {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null)
                return;
            const ticket = await TicketService.obtenerTicketPorId(id, req.usuario.id, req.usuario.rol);
            res.json({ success: true, data: ticket });
        }
        catch (error) {
            next(error);
        }
    }
    static async crearTicket(req, res, next) {
        try {
            const solicitante_id = req.usuario?.id;
            if (!solicitante_id) {
                next(new AppError('No autenticado', 401));
                return;
            }
            const { titulo, descripcion, prioridad, categoria_id, area_id, activo_id, } = req.body;
            // Construimos el input sin incluir activo_id si no viene
            // exactOptionalPropertyTypes exige que las propiedades opcionales
            // simplemente no existan en el objeto — no que valgan undefined
            const input = {
                titulo,
                descripcion,
                prioridad,
                categoria_id,
                area_id,
                solicitante_id,
                ...(activo_id && { activo_id }),
            };
            const nuevoTicket = await TicketService.crearTicket(input);
            res.status(201).json({
                success: true,
                data: nuevoTicket,
                message: 'Ticket creado exitosamente',
            });
        }
        catch (error) {
            next(error);
        }
    }
    static async tomarTicket(req, res, next) {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null)
                return;
            const tecnico_id = req.usuario.id;
            const ticket = await TicketService.tomarTicket(id, tecnico_id);
            res.json({
                success: true,
                data: ticket,
                message: 'Ticket asignado correctamente',
            });
        }
        catch (error) {
            next(error);
        }
    }
    static async resolverTicket(req, res, next) {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null)
                return;
            // 1. Confiamos ciegamente en el body porque el middleware ya lo validó
            // 2. Ya no extraemos tiempo_atencion_min
            const { solucion_aplicada } = req.body;
            // 3. Pasamos solo la solución al servicio
            const ticket = await TicketService.resolverTicket(id, req.usuario.id, { solucion_aplicada });
            res.json({ success: true, data: ticket, message: 'Ticket resuelto' });
        }
        catch (error) {
            next(error);
        }
    }
    static async cerrarTicket(req, res, next) {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null)
                return;
            const { calificacion, comentario } = req.body;
            if (!calificacion || calificacion < 1 || calificacion > 5) {
                next(new AppError('La calificación debe estar entre 1 y 5', 400));
                return;
            }
            const resultado = await TicketService.cerrarYEvaluar(id, req.usuario.id, calificacion, comentario);
            res.json({
                success: true,
                data: resultado,
                message: 'Ticket cerrado y evaluado exitosamente',
            });
        }
        catch (error) {
            next(error);
        }
    }
    static async agregarComentario(req, res, next) {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null)
                return;
            const { comentario, es_publico } = req.body;
            if (!comentario?.trim()) {
                next(new AppError('El comentario no puede estar vacío', 400));
                return;
            }
            const seguimiento = await TicketService.agregarComentario(id, {
                comentario,
                es_publico: es_publico ?? false,
                usuario_id: req.usuario.id,
            });
            res.status(201).json({ success: true, data: seguimiento });
        }
        catch (error) {
            next(error);
        }
    }
    static async asignarTecnicoPorAdmin(req, res, next) {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null)
                return;
            const { tecnico_id } = req.body;
            if (!tecnico_id) {
                next(new AppError('El campo tecnico_id es obligatorio', 400));
                return;
            }
            const ticket = await TicketService.asignarTecnicoPorAdmin(id, tecnico_id, req.usuario.id);
            res.json({
                success: true,
                data: ticket,
                message: 'Técnico asignado correctamente',
            });
        }
        catch (error) {
            next(error);
        }
    }
    static async iniciarTrabajo(req, res, next) {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null)
                return;
            const ticket = await TicketService.iniciarTrabajo(id, req.usuario.id);
            res.json({ success: true, data: ticket, message: 'Trabajo iniciado' });
        }
        catch (error) {
            next(error);
        }
    }
    static async ponerEnEspera(req, res, next) {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null)
                return;
            const { motivo } = req.body;
            if (!motivo?.trim()) {
                next(new AppError('El motivo es obligatorio para poner en espera', 400));
                return;
            }
            const ticket = await TicketService.ponerEnEspera(id, req.usuario.id, motivo.trim());
            res.json({ success: true, data: ticket });
        }
        catch (error) {
            next(error);
        }
    }
    static async reanudar(req, res, next) {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null)
                return;
            const ticket = await TicketService.reanudar(id, req.usuario.id);
            res.json({ success: true, data: ticket, message: 'Ticket reanudado' });
        }
        catch (error) {
            next(error);
        }
    }
    // static async cancelarTicket(
    //     req: Request,
    //     res: Response,
    //     next: NextFunction
    // ): Promise<void> {
    //     try {
    //         const id = extraerParamId(req.params, 'id', next);
    //         if (id === null) return;
    //         const { motivo } = req.body as { motivo: string };
    //         if (!motivo?.trim()) {
    //             next(new AppError('El motivo de cancelación es obligatorio', 400));
    //             return;
    //         }
    //         const ticket = await TicketService.cancelarTicket(
    //             id,
    //             req.usuario!.id,
    //             motivo.trim()
    //         );
    //         res.json({ success: true, data: ticket, message: 'Ticket cancelado' });
    //     } catch (error) {
    //         next(error);
    //     }
    // }
    static async cancelarTicket(req, res, next) {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null)
                return;
            const { motivo } = req.body;
            if (!motivo?.trim()) {
                next(new AppError('El motivo de cancelación es obligatorio', 400));
                return;
            }
            const ticket = await TicketService.cancelarTicket(id, req.usuario.id, req.usuario.rol, // ← el dato que faltaba pasar
            motivo.trim());
            res.json({ success: true, data: ticket, message: 'Ticket cancelado' });
        }
        catch (error) {
            next(error);
        }
    }
    static async vincularActivo(req, res, next) {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null)
                return;
            const { activo_id } = req.body;
            const ticket = await TicketService.vincularActivo(id, activo_id, req.usuario.id);
            res.json({
                success: true,
                data: ticket,
                message: activo_id
                    ? 'Equipo vinculado al ticket'
                    : 'Equipo desvinculado del ticket',
            });
        }
        catch (error) {
            next(error);
        }
    }
}
