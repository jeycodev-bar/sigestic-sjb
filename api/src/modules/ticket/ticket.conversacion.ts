// A quién se avisa cuando alguien aporta algo público a la conversación de un ticket
import { RolUsuario, type Prisma } from '#generated/prisma/index.js';

export async function destinatariosDeRespuesta(
    tx: Prisma.TransactionClient,
    ticket: { solicitante_id: string; tecnico_id: string | null; tecnico: { activo: boolean } | null },
    autorId: string,
    autorGestiona: boolean
): Promise<string[]> {
    let ids: string[];
    if (autorGestiona) {
        ids = [ticket.solicitante_id];
    } else if (ticket.tecnico_id && ticket.tecnico?.activo) {
        ids = [ticket.tecnico_id];
    } else {
        const administradores = await tx.usuario.findMany({
            where: { rol: RolUsuario.ADMINISTRADOR, activo: true },
            select: { id: true },
        });
        ids = administradores.map((a) => a.id);
    }
    return ids.filter((id) => id !== autorId);
}
