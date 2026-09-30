// api/src/modules/ticket/ticket.controller.ts
import type { Request, Response, NextFunction } from 'express';
import { TicketService } from './ticket.service.js';
import type { CrearTicketInput } from './ticket.service.js';
import type {
    ResolverTicketInput, FiltrosTicket, MotivoTicketInput, CrearTicketDTO,
    AgregarComentarioInput
} from './ticket.schema.js';
import { extraerParamId, usuarioAutenticado } from '#shared/utils/request.utils.js';
import { ValidationError, UnauthorizedError } from '#shared/errors/index.js';

export class TicketController {

    static async obtenerTodosLosTickets(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const filtros = req.validated?.query as FiltrosTicket;
            const usuario = usuarioAutenticado(req);
            const resultado = await TicketService.obtenerTodosLosTickets(
                filtros,
                // req.usuario!.id,
                // req.usuario!.rol
                usuario.id,
                usuario.rol
            );

            // Retornamos directamente los datos nativos de Prisma sin modificar nombres de propiedades
            res.status(200).json({
                success: true,
                data: resultado.data,
                meta: {
                    pagination: resultado.pagination,
                },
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
            const ticket = await TicketService.obtenerTicketPorId(
                id,
                // req.usuario!.id,
                // req.usuario!.rol
                usuario.id,
                usuario.rol
            );
            res.json({ success: true, data: ticket });
        } catch (error) {
            next(error);
        }
    }

    static async crearTicket(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const solicitante_id = req.usuario?.id;
            if (!solicitante_id) {
                next(new UnauthorizedError('No autenticado'));
                return;
            }

            const {
                titulo,
                descripcion,
                prioridad,
                categoria_id,
                area_id,
                activo_id,
            } = req.body as CrearTicketDTO;

            // Construimos el input sin incluir activo_id si no viene —
            // exactOptionalPropertyTypes exige que las propiedades opcionales
            // simplemente no existan en el objeto, no que valgan undefined.
            const input: CrearTicketInput = {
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
        } catch (error) {
            next(error);
        }
    }

    static async tomarTicket(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            // const tecnico_id = req.usuario!.id;
            const tecnico_id = usuarioAutenticado(req).id;
            const ticket = await TicketService.tomarTicket(id, tecnico_id);
            res.json({
                success: true,
                data: ticket,
                message: 'Ticket asignado correctamente',
            });
        } catch (error) {
            next(error);
        }
    }

    static async resolverTicket(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            // El middleware de validación ya garantizó la forma del body
            const { solucion_aplicada } = req.body as ResolverTicketInput;

            const ticket = await TicketService.resolverTicket(
                id,
                // req.usuario!.id,
                usuarioAutenticado(req).id,
                { solucion_aplicada }
            );

            res.json({ success: true, data: ticket, message: 'Ticket resuelto' });
        } catch (error) {
            next(error);
        }
    }

    static async cerrarTicket(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            const { calificacion, comentario } = req.body as {
                calificacion: number;
                comentario?: string;
            };

            if (!calificacion || calificacion < 1 || calificacion > 5) {
                next(new ValidationError('La calificación debe estar entre 1 y 5'));
                return;
            }

            const usuario = usuarioAutenticado(req);
            const resultado = await TicketService.cerrarYEvaluar(
                id,
                // req.usuario!.id,
                usuario.id,
                calificacion,
                comentario
            );
            res.json({
                success: true,
                data: resultado,
                message: 'Ticket cerrado y evaluado exitosamente',
            });
        } catch (error) {
            next(error);
        }
    }

    static async agregarComentario(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            // El middleware de validación ya garantizó forma y longitud —
            // mismo patrón que resolverTicket/ponerEnEspera/cancelarTicket.
            const { comentario, es_publico } = req.body as AgregarComentarioInput;

            const seguimiento = await TicketService.agregarComentario(id, {
                comentario,
                es_publico,
                // usuario_id: req.usuario!.id,
                usuario_id: usuarioAutenticado(req).id,
            });
            res.status(201).json({ success: true, data: seguimiento });
        } catch (error) {
            next(error);
        }
    }

    static async asignarTecnicoPorAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            const { tecnico_id } = req.body as { tecnico_id: string };

            if (!tecnico_id) {
                next(new ValidationError('El campo tecnico_id es obligatorio'));
                return;
            }

            const usuario = usuarioAutenticado(req);
            const ticket = await TicketService.asignarTecnicoPorAdmin(
                id,
                tecnico_id,
                // req.usuario!.id
                usuario.id
            );
            res.json({
                success: true,
                data: ticket,
                message: 'Técnico asignado correctamente',
            });
        } catch (error) {
            next(error);
        }
    }

    static async iniciarTrabajo(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            // const ticket = await TicketService.iniciarTrabajo(id, req.usuario!.id);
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

            // El middleware de validación ya garantizó motivo con longitud mínima
            const { motivo } = req.body as MotivoTicketInput;

            const ticket = await TicketService.ponerEnEspera(
                id,
                // req.usuario!.id,
                usuarioAutenticado(req).id,
                motivo.trim()
            );
            res.json({ success: true, data: ticket });
        } catch (error) {
            next(error);
        }
    }

    static async reanudar(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            // const ticket = await TicketService.reanudar(id, req.usuario!.id);
            const ticket = await TicketService.reanudar(id, usuarioAutenticado(req).id);
            res.json({ success: true, data: ticket, message: 'Ticket reanudado' });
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
            const ticket = await TicketService.cancelarTicket(
                id,
                // req.usuario!.id,
                // req.usuario!.rol,
                usuario.id,
                usuario.rol,
                motivo.trim()
            );
            res.json({ success: true, data: ticket, message: 'Ticket cancelado' });
        } catch (error) {
            next(error);
        }
    }

    static async vincularActivo(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const id = extraerParamId(req.params, 'id', next);
            if (id === null) return;

            const { activo_id } = req.body as { activo_id: string | null };

            const usuario = usuarioAutenticado(req);
            const ticket = await TicketService.vincularActivo(
                id,
                activo_id,
                // req.usuario!.id
                usuario.id
            );
            res.json({
                success: true,
                data: ticket,
                message: activo_id
                    ? 'Equipo vinculado al ticket'
                    : 'Equipo desvinculado del ticket',
            });
        } catch (error) {
            next(error);
        }
    }
}