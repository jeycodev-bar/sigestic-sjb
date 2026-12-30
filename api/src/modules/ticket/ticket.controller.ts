// api/src/modules/ticket/ticket.controller.ts
import type { Request, Response, NextFunction } from 'express';
import { TicketService } from './ticket.service.js';
import type {
    ResolverTicketInput,
    FiltrosTicket,
    MotivoTicketInput,
    CrearTicketDTO,
    ClasificarTicketDTO,
    AgregarComentarioInput,
    CerrarTicketInput,
    AsignarTecnicoInput,
    VincularActivoInput,
} from './ticket.schema.js';
import { extraerParamId, usuarioAutenticado } from '#shared/utils/request.utils.js';

// Todo el body y la query llegan ya validados por Zod en las rutas; aquí solo
// se extrae el usuario y se delega en el servicio.
export class TicketController {

    static async obtenerTodosLosTickets(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const filtros = req.validated?.query as FiltrosTicket;
            const usuario = usuarioAutenticado(req);
            const resultado = await TicketService.obtenerTodosLosTickets(filtros, usuario.id, usuario.rol);

            res.status(200).json({
                success: true,
                data: resultado.data,
                meta: { pagination: resultado.pagination },
            });
        } catch (error) {
            next(error);
        }
    }

    static async obtenerTicketPorId(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            const usuario = usuarioAutenticado(req);
            const ticket = await TicketService.obtenerTicketPorId(id, usuario.id, usuario.rol);
            res.json({ success: true, data: ticket });
        } catch (error) {
            next(error);
        }
    }

    static async clasificarTicket(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id, rol } = usuarioAutenticado(req);
            const ticket = await TicketService.clasificarTicket(
                req.params.id as string,
                { id, rol },
                req.body as ClasificarTicketDTO
            );
            res.json({ success: true, data: ticket, message: 'Clasificación actualizada' });
        } catch (error) {
            next(error);
        }
    }

    static async crearTicket(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id, rol } = usuarioAutenticado(req);
            const nuevoTicket = await TicketService.crearTicket({
                ...(req.body as CrearTicketDTO),
                actor: { id, rol },
            });
            res.status(201).json({ success: true, data: nuevoTicket, message: 'Ticket creado exitosamente' });
        } catch (error) {
            next(error);
        }
    }

    static async tomarTicket(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            const ticket = await TicketService.tomarTicket(id, usuarioAutenticado(req).id);
            res.json({ success: true, data: ticket, message: 'Ticket asignado correctamente' });
        } catch (error) {
            next(error);
        }
    }

    static async asignarTecnicoPorAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            const { tecnico_id } = req.body as AsignarTecnicoInput;
            const ticket = await TicketService.asignarTecnicoPorAdmin(id, tecnico_id, usuarioAutenticado(req).id);
            res.json({ success: true, data: ticket, message: 'Técnico asignado correctamente' });
        } catch (error) {
            next(error);
        }
    }

    static async iniciarTrabajo(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            const ticket = await TicketService.iniciarTrabajo(id, usuarioAutenticado(req).id);
            res.json({ success: true, data: ticket, message: 'Trabajo iniciado' });
        } catch (error) {
            next(error);
        }
    }

    static async ponerEnEspera(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            const { motivo } = req.body as MotivoTicketInput;
            const ticket = await TicketService.ponerEnEspera(id, usuarioAutenticado(req).id, motivo.trim());
            res.json({ success: true, data: ticket });
        } catch (error) {
            next(error);
        }
    }

    static async reanudar(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            const ticket = await TicketService.reanudar(id, usuarioAutenticado(req).id);
            res.json({ success: true, data: ticket, message: 'Ticket reanudado' });
        } catch (error) {
            next(error);
        }
    }

    static async resolverTicket(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            const { solucion_aplicada } = req.body as ResolverTicketInput;
            const ticket = await TicketService.resolverTicket(id, usuarioAutenticado(req).id, { solucion_aplicada });
            res.json({ success: true, data: ticket, message: 'Ticket resuelto' });
        } catch (error) {
            next(error);
        }
    }

    static async cerrarTicket(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            const { calificacion, comentario } = req.body as CerrarTicketInput;
            const resultado = await TicketService.cerrarYEvaluar(
                id,
                usuarioAutenticado(req).id,
                calificacion,
                comentario
            );
            res.json({ success: true, data: resultado, message: 'Ticket cerrado y evaluado exitosamente' });
        } catch (error) {
            next(error);
        }
    }

    static async cancelarTicket(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            const { motivo } = req.body as MotivoTicketInput;
            const usuario = usuarioAutenticado(req);
            const ticket = await TicketService.cancelarTicket(id, usuario.id, usuario.rol, motivo.trim());
            res.json({ success: true, data: ticket, message: 'Ticket cancelado' });
        } catch (error) {
            next(error);
        }
    }

    static async agregarComentario(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            const { comentario, es_publico } = req.body as AgregarComentarioInput;
            const seguimiento = await TicketService.agregarComentario(id, {
                comentario,
                es_publico,
                usuario_id: usuarioAutenticado(req).id,
                usuario_rol: usuarioAutenticado(req).rol,
            });
            res.status(201).json({ success: true, data: seguimiento });
        } catch (error) {
            next(error);
        }
    }

    static async vincularActivo(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            const { activo_id } = req.body as VincularActivoInput;
            const usuario = usuarioAutenticado(req);
            const ticket = await TicketService.vincularActivo(id, activo_id, usuario.id, usuario.rol);
            res.json({
                success: true,
                data: ticket,
                message: activo_id ? 'Equipo vinculado al ticket' : 'Equipo desvinculado del ticket',
            });
        } catch (error) {
            next(error);
        }
    }
}
