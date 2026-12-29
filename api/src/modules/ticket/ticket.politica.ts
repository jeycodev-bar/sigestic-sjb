// Regla única de acceso a un ticket: la usan el listado, el detalle y las acciones.
// Las dos funciones expresan la MISMA regla (consulta y objeto ya cargado).
import { EstadoTicket, RolUsuario, type Prisma } from '#generated/prisma/index.js';

export function condicionVisibilidad(usuarioId: string, rol: RolUsuario): Prisma.TicketWhereInput {
    switch (rol) {
        case RolUsuario.SOLICITANTE:
            return { solicitante_id: usuarioId };
        case RolUsuario.TECNICO:
            return {
                OR: [{ tecnico_id: usuarioId }, { estado: EstadoTicket.PENDIENTE, tecnico_id: null }],
            };
        case RolUsuario.ADMINISTRADOR:
            return {};
    }
}

export function puedeAccederTicket(
    ticket: { solicitante_id?: string; tecnico_id: string | null; estado: EstadoTicket },
    usuarioId: string,
    rol: RolUsuario
): boolean {
    switch (rol) {
        case RolUsuario.SOLICITANTE:
            return ticket.solicitante_id === usuarioId;
        case RolUsuario.TECNICO:
            return (
                ticket.tecnico_id === usuarioId ||
                (ticket.estado === EstadoTicket.PENDIENTE && ticket.tecnico_id === null)
            );
        case RolUsuario.ADMINISTRADOR:
            return true;
    }
}
