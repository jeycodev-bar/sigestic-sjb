// api/src/modules/ticket/casos-de-uso/crear.ts
// Registro de un ticket.
import prisma from '#shared/config/prisma.js';
import { anioActualLima } from '#shared/utils/fecha.util.js';
import { emitirTicketNuevo } from '#shared/sockets/socketEmitter.js';
import { transaccionConAvisos } from '#modules/notificacion/notificacion.transaccion.js';
import { NotFoundError, InvalidStateError } from '#shared/errors/index.js';
import { EstadoTicket, EstadoActivo, RolUsuario, TipoAccion, TipoNotificacion, type Prioridad } from '#generated/prisma/index.js';
import { buildSocketPayload, registrarSeguimiento } from '../ticket.comun.js';

export interface CrearTicketInput {
    titulo: string;
    descripcion: string;
    prioridad: Prioridad;
    categoria_id: string;
    area_id: string;
    solicitante_id: string;
    activo_id?: string;
}

export async function crearTicket(data: CrearTicketInput) {
    const [categoria, area, activo] = await Promise.all([
        prisma.categoriaProblema.findUnique({ where: { id: data.categoria_id }, select: { id: true, activo: true } }),
        prisma.area.findUnique({ where: { id: data.area_id }, select: { id: true, activo: true } }),
        data.activo_id
            ? prisma.activo.findUnique({ where: { id: data.activo_id }, select: { id: true, estado: true } })
            : Promise.resolve(null),
    ]);

    if (!categoria) throw new NotFoundError('Categoría de problema');
    if (!categoria.activo) throw new InvalidStateError('La categoría de problema está inactiva');
    if (!area) throw new NotFoundError('Área');
    if (!area.activo) throw new InvalidStateError('El área está inactiva');
    if (data.activo_id) {
        if (!activo) throw new NotFoundError('Activo');
        if (activo.estado === EstadoActivo.DE_BAJA) {
            throw new InvalidStateError('No se puede vincular un activo dado de baja');
        }
    }

    const ticket = await transaccionConAvisos(async (tx, avisar) => {
        // Contador por año (hora de Lima), incrementado de forma atómica dentro de la
        // misma transacción: se reinicia cada año y, si la creación falla, no deja huecos.
        const anio = anioActualLima();
        const [{ ultimo }] = await tx.$queryRaw<[{ ultimo: number }]>`
            INSERT INTO ticket_contador (anio, ultimo) VALUES (${anio}, 1)
            ON CONFLICT (anio) DO UPDATE SET ultimo = ticket_contador.ultimo + 1
            RETURNING ultimo
        `;
        const numeroTicket = `TIC-${String(anio)}-${String(ultimo).padStart(4, '0')}`;

        const nuevo = await tx.ticket.create({
            data: {
                numero_ticket: numeroTicket,
                titulo: data.titulo,
                descripcion: data.descripcion,
                prioridad: data.prioridad,
                categoria_id: data.categoria_id,
                area_id: data.area_id,
                solicitante_id: data.solicitante_id,
                activo_id: data.activo_id ?? null,
                estado: EstadoTicket.PENDIENTE,
            },
        });

        await registrarSeguimiento(tx, {
            ticketId: nuevo.id,
            usuarioId: data.solicitante_id,
            tipo: TipoAccion.CREACION,
            comentario: 'Ticket registrado en el sistema.',
            de: null,
            a: EstadoTicket.PENDIENTE,
        });


        await avisar({
            ticket_id: nuevo.id,
            destinatario_id: nuevo.solicitante_id,
            tipo: TipoNotificacion.CREACION_TICKET,
            titulo: `Ticket ${nuevo.numero_ticket} registrado`,
            mensaje: 'Tu ticket fue registrado. Te notificaremos cuando sea asignado.',
        });

        // Cada técnico o administrador recibe la suya, sin correo: un correo por
        // ticket nuevo a todo el equipo sería spam
        const staff = await tx.usuario.findMany({
            where: { rol: { in: [RolUsuario.TECNICO, RolUsuario.ADMINISTRADOR] }, activo: true },
            select: { id: true },
        });
        for (const miembro of staff) {
            await avisar({
                ticket_id: nuevo.id,
                destinatario_id: miembro.id,
                tipo: TipoNotificacion.CREACION_TICKET,
                titulo: `Nuevo ticket: ${nuevo.numero_ticket}`,
                mensaje: `${nuevo.titulo} — Prioridad ${nuevo.prioridad}.`,
                enviar_email: false,
            });
        }

        return nuevo;
    });

    emitirTicketNuevo(buildSocketPayload(ticket));

    return ticket;
}
