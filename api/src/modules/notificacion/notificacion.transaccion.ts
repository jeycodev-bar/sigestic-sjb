// El cambio de negocio y sus notificaciones se confirman juntos o no se confirman.
import prisma from '#shared/config/prisma.js';
import type { Notificacion, Prisma } from '#generated/prisma/index.js';
import { NotificacionService, type CrearNotificacionDTO } from './notificacion.service.js';

export type Avisar = (dto: CrearNotificacionDTO) => Promise<void>;

export async function transaccionConAvisos<T>(
    trabajo: (tx: Prisma.TransactionClient, avisar: Avisar) => Promise<T>
): Promise<T> {
    const pendientes: Notificacion[] = [];

    const resultado = await prisma.$transaction((tx) =>
        trabajo(tx, async (dto) => {
            pendientes.push(await NotificacionService.registrar(tx, dto));
        })
    );

    for (const notificacion of pendientes) void NotificacionService.despachar(notificacion);
    return resultado;
}
