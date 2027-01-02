// api/src/modules/ticket/casos-de-uso/crear.ts
// Registro de un ticket.
import { iniciarRelojes } from '#modules/sla/sla.relojes.js';
import prisma from '#shared/config/prisma.js';
import { anioActualLima } from '#shared/utils/fecha.util.js';
import { emitirTicketNuevo } from '#shared/sockets/socketEmitter.js';
import { transaccionConAvisos } from '#modules/notificacion/notificacion.transaccion.js';
import { NotFoundError, ForbiddenError, InvalidStateError } from '#shared/errors/index.js';
import { EstadoTicket, EstadoActivo, RolUsuario, TipoAccion, TipoNotificacion, CanalTicket, TipoTicket, type Impacto, type Urgencia } from '#generated/prisma/index.js';
import { exigirServicioDisponible } from '../ticket.servicio.js';
import { clasificar } from '../ticket.prioridad.js';
import { buildSocketPayload, registrarSeguimiento } from '../ticket.comun.js';

export interface CrearTicketInput {
    titulo: string;
    descripcion: string;
    tipo: TipoTicket;
    impacto?: Impacto | undefined;
    urgencia?: Urgencia | undefined;
    categoria_id?: string | undefined;
    servicio_id?: string | undefined;
    activo_id?: string | undefined;
    solicitante_id?: string | undefined;
    area_id?: string | undefined;
    canal?: CanalTicket | undefined;
    actor: { id: string; rol: RolUsuario };
}

/** Decide para quién es el ticket: el área siempre sale de esa cuenta. */
async function resolverSolicitante(data: CrearTicketInput) {
    const { actor } = data;
    const esPersonal = actor.rol !== RolUsuario.SOLICITANTE;
    const solicitanteId = data.solicitante_id ?? actor.id;

    if (!esPersonal && (solicitanteId !== actor.id || (data.canal && data.canal !== CanalTicket.WEB))) {
        throw new ForbiddenError('Solo el personal de TIC puede registrar a nombre de otra persona');
    }

    const solicitante = await prisma.usuario.findUnique({
        where: { id: solicitanteId },
        select: { id: true, activo: true, area_id: true },
    });
    if (!solicitante) throw new NotFoundError('Solicitante');
    if (!solicitante.activo) throw new InvalidStateError('El solicitante está inactivo');

    if (!esPersonal && data.area_id && data.area_id !== solicitante.area_id) {
        throw new ForbiddenError('El área se toma de tu cuenta y no se puede cambiar');
    }
    // El personal solo indica el área cuando la cuenta del solicitante no tiene una
    const areaId = solicitante.area_id ?? (esPersonal ? data.area_id : undefined);
    if (!areaId) {
        throw new InvalidStateError('La cuenta no tiene un área asignada. Contacta al administrador.');
    }
    return { solicitanteId, areaId, esPersonal };
}

export async function crearTicket(data: CrearTicketInput) {
    const { solicitanteId, areaId, esPersonal } = await resolverSolicitante(data);

    // En una solicitud, el servicio decide categoría y prioridad
    const servicio =
        data.tipo === TipoTicket.SOLICITUD ? await exigirServicioDisponible(data.servicio_id) : null;
    const categoriaId = servicio?.categoria_id ?? data.categoria_id;
    if (!categoriaId) throw new InvalidStateError('Indica la categoría del incidente');

    const [categoria, area, activo] = await Promise.all([
        prisma.categoriaProblema.findUnique({
            where: { id: categoriaId },
            select: { id: true, activo: true },
        }),
        prisma.area.findUnique({ where: { id: areaId }, select: { id: true, activo: true } }),
        data.activo_id
            ? prisma.activo.findUnique({
                  where: { id: data.activo_id },
                  select: { id: true, estado: true, area_id: true, usuario_asignado_id: true },
              })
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
        if (!esPersonal && activo.area_id !== areaId && activo.usuario_asignado_id !== solicitanteId) {
            throw new ForbiddenError('Solo puedes indicar equipos de tu área o asignados a ti');
        }
    }

    const clasificacion = clasificar(data, servicio?.prioridad ?? null);
    const aNombreDeOtro = data.actor.id !== solicitanteId;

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
                ...clasificacion,
                canal: data.canal ?? CanalTicket.WEB,
                registrado_por_id: aNombreDeOtro ? data.actor.id : null,
                categoria_id: categoriaId,
                servicio_id: servicio?.id ?? null,
                area_id: areaId,
                solicitante_id: solicitanteId,
                activo_id: data.activo_id ?? null,
                estado: EstadoTicket.PENDIENTE,
            },
        });

        await registrarSeguimiento(tx, {
            ticketId: nuevo.id,
            usuarioId: data.actor.id,
            tipo: TipoAccion.CREACION,
            comentario: aNombreDeOtro
                ? 'Ticket registrado por el personal de TIC a nombre del solicitante.'
                : 'Ticket registrado en el sistema.',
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

        await iniciarRelojes(tx, nuevo.id);

        return nuevo;
    });

    emitirTicketNuevo(buildSocketPayload(ticket));

    return ticket;
}
