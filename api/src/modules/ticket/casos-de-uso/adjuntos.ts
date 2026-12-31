// api/src/modules/ticket/casos-de-uso/adjuntos.ts
// Subir, descargar y retirar archivos. Cada operación comprueba el permiso vigente.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import prisma from '#shared/config/prisma.js';
import { transaccionConAvisos } from '#modules/notificacion/notificacion.transaccion.js';
import { emitirNotaInterna, emitirTicketActualizado } from '#shared/sockets/socketEmitter.js';
import { ForbiddenError, InvalidStateError, NotFoundError, ValidationError } from '#shared/errors/index.js';
import { detectarExtension, MIME_POR_EXTENSION, nombreSeguro } from '#shared/utils/tipoArchivo.util.js';
import { EstadoTicket, RolUsuario, TipoAccion, TipoNotificacion } from '#generated/prisma/index.js';
import { puedeAccederTicket, puedeGestionarTicket, puedeLeerTicket, veSoloLoPublico } from '../ticket.politica.js';
import { destinatariosDeRespuesta } from '../ticket.conversacion.js';
import { buildSocketPayload } from '../ticket.comun.js';

export const MAX_ADJUNTOS = 5;
const DIRECTORIO = path.resolve('uploads/adjuntos');

const DATOS_TICKET = {
    id: true,
    numero_ticket: true,
    titulo: true,
    estado: true,
    prioridad: true,
    area_id: true,
    activo_id: true,
    solicitante_id: true,
    tecnico_id: true,
    tecnico: { select: { activo: true } },
} as const;

/** Lo que la API muestra de un adjunto: nunca la ruta en disco. */
export const SELECT_ADJUNTO = {
    id: true,
    nombre_archivo: true,
    tipo_mime: true,
    tamanio_bytes: true,
    fecha_subida: true,
    es_publico: true,
    subido_por: { select: { id: true, nombre: true } },
} as const;

interface Actor {
    id: string;
    rol: RolUsuario;
}

const estaAbierto = (estado: EstadoTicket) =>
    estado !== EstadoTicket.CERRADO && estado !== EstadoTicket.CANCELADO;

/**
 * El solicitante recibe el evento si el archivo es público o si cambia la existencia de cupo.
 * El evento no lleva datos del archivo: solo hace que la pantalla vuelva a consultar.
 */
function refrescar(ticket: Parameters<typeof buildSocketPayload>[0], avisarSolicitante: boolean): void {
    const payload = buildSocketPayload(ticket);
    if (avisarSolicitante) emitirTicketActualizado(payload);
    else emitirNotaInterna(payload);
}

export async function subirAdjunto(
    ticketId: string,
    actor: Actor,
    archivo: { buffer: Buffer; originalname: string } | undefined,
    pedidoPublico: boolean
) {
    if (!archivo) throw new ValidationError('Adjunta un archivo');
    const extension = detectarExtension(archivo.buffer);
    if (!extension) throw new ValidationError('Tipo de archivo no permitido. Use JPG, PNG, WebP o PDF.');

    const nombre = nombreSeguro(archivo.originalname, extension);
    const enDisco = `${crypto.randomUUID()}.${extension}`;
    const destino = path.join(DIRECTORIO, enDisco);

    try {
        const { adjunto, ticket, llenaElCupo } = await transaccionConAvisos(async (tx, avisar) => {
            // Bloquea el ticket: dos subidas simultáneas no pueden superar el máximo
            await tx.$queryRaw`SELECT id FROM tickets WHERE id = ${ticketId}::uuid FOR UPDATE`;
            const ticket = await tx.ticket.findUnique({ where: { id: ticketId }, select: DATOS_TICKET });
            if (!ticket) throw new NotFoundError('Ticket');
            if (!puedeAccederTicket(ticket, actor.id, actor.rol)) {
                throw new ForbiddenError('No tienes permiso sobre este ticket');
            }
            if (!estaAbierto(ticket.estado)) {
                throw new InvalidStateError('No se pueden adjuntar archivos a tickets cerrados o cancelados');
            }
            const vigentes = await tx.adjuntoTicket.count({ where: { ticket_id: ticketId, retirado_en: null } });
            if (vigentes >= MAX_ADJUNTOS) {
                throw new InvalidStateError(`Cada ticket admite hasta ${MAX_ADJUNTOS} archivos`);
            }

            const gestiona = puedeGestionarTicket(ticket, actor.id, actor.rol);
            const esPublico = gestiona ? pedidoPublico : true;

            const seguimiento = await tx.seguimientoTicket.create({
                data: {
                    ticket_id: ticketId,
                    usuario_id: actor.id,
                    tipo_accion: TipoAccion.ADJUNTO,
                    comentario: `Archivo adjuntado: ${nombre}`,
                    es_publico: esPublico,
                },
            });

            await fs.promises.mkdir(DIRECTORIO, { recursive: true });
            await fs.promises.writeFile(destino, archivo.buffer, { flag: 'wx' });
            const adjunto = await tx.adjuntoTicket.create({
                data: {
                    ticket_id: ticketId,
                    nombre_archivo: nombre,
                    ruta: `uploads/adjuntos/${enDisco}`,
                    tipo_mime: MIME_POR_EXTENSION[extension],
                    tamanio_bytes: archivo.buffer.length,
                    sha256: crypto.createHash('sha256').update(archivo.buffer).digest('hex'),
                    es_publico: esPublico,
                    subido_por_id: actor.id,
                    seguimiento_id: seguimiento.id,
                },
                select: SELECT_ADJUNTO,
            });

            if (esPublico) {
                for (const destinatario_id of await destinatariosDeRespuesta(tx, ticket, actor.id, gestiona)) {
                    await avisar({
                        ticket_id: ticketId,
                        destinatario_id,
                        tipo: TipoNotificacion.COMENTARIO_PUBLICO,
                        titulo: `Nuevo archivo en ${ticket.numero_ticket}`,
                        mensaje: `Se adjuntó un archivo al ticket "${ticket.titulo}".`,
                    });
                }
            }
            return { adjunto, ticket, llenaElCupo: vigentes + 1 >= MAX_ADJUNTOS };
        });

        refrescar(ticket, adjunto.es_publico || llenaElCupo);
        return adjunto;
    } catch (error) {
        await fs.promises.rm(destino, { force: true }); // sin registro no queda archivo
        throw error;
    }
}

export async function obtenerAdjunto(ticketId: string, adjuntoId: string, actor: Actor) {
    const ticket = await prisma.ticket.findUnique({ where: { id: ticketId }, select: DATOS_TICKET });
    if (!ticket) throw new NotFoundError('Ticket');
    if (!puedeLeerTicket(ticket, actor.id, actor.rol)) {
        throw new ForbiddenError('No tienes permiso sobre este ticket');
    }
    const adjunto = await prisma.adjuntoTicket.findFirst({
        where: {
            id: adjuntoId,
            ticket_id: ticketId,
            retirado_en: null,
            ...(veSoloLoPublico(ticket, actor.id, actor.rol) && { es_publico: true }),
        },
        select: { nombre_archivo: true, ruta: true },
    });
    if (!adjunto) throw new NotFoundError('Archivo');

    const archivo = path.join(DIRECTORIO, path.basename(adjunto.ruta));
    if (!fs.existsSync(archivo)) throw new NotFoundError('Archivo');
    return { archivo, nombre: adjunto.nombre_archivo };
}

/** Oculta el archivo y deja constancia. No se borra hasta que se defina la conservación. */
export async function retirarAdjunto(ticketId: string, adjuntoId: string, actor: Actor) {
    const { ticket, avisarSolicitante } = await prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM tickets WHERE id = ${ticketId}::uuid FOR UPDATE`;
        const ticket = await tx.ticket.findUnique({ where: { id: ticketId }, select: DATOS_TICKET });
        if (!ticket) throw new NotFoundError('Ticket');
        const adjunto = await tx.adjuntoTicket.findFirst({
            where: { id: adjuntoId, ticket_id: ticketId, retirado_en: null },
            select: { nombre_archivo: true, es_publico: true, subido_por_id: true },
        });
        if (!adjunto) throw new NotFoundError('Archivo');

        if (actor.rol !== RolUsuario.ADMINISTRADOR) {
            if (adjunto.subido_por_id !== actor.id || !puedeAccederTicket(ticket, actor.id, actor.rol)) {
                throw new ForbiddenError('Solo puedes retirar tus propios archivos');
            }
            if (!estaAbierto(ticket.estado)) {
                throw new InvalidStateError('El ticket ya no admite cambios en sus archivos');
            }
        }

        const vigentes = await tx.adjuntoTicket.count({ where: { ticket_id: ticketId, retirado_en: null } });
        const { count } = await tx.adjuntoTicket.updateMany({
            where: { id: adjuntoId, retirado_en: null },
            data: { retirado_en: new Date(), retirado_por_id: actor.id },
        });
        if (count === 0) throw new NotFoundError('Archivo');
        await tx.seguimientoTicket.create({
            data: {
                ticket_id: ticketId,
                usuario_id: actor.id,
                tipo_accion: TipoAccion.ADJUNTO,
                comentario: `Archivo retirado: ${adjunto.nombre_archivo}`,
                es_publico: adjunto.es_publico,
            },
        });
        // Retirar de un ticket lleno libera cupo
        return { ticket, avisarSolicitante: adjunto.es_publico || vigentes >= MAX_ADJUNTOS };
    });

    refrescar(ticket, avisarSolicitante);
}
