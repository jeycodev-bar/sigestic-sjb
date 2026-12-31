// Prioridad = impacto × urgencia (matriz aprobada por la Municipalidad)
import { TipoTicket, type Prioridad, type Impacto, type Urgencia } from '#generated/prisma/index.js';
import { InvalidStateError } from '#shared/errors/index.js';

export const MATRIZ_PRIORIDAD: Readonly<Record<Impacto, Record<Urgencia, Prioridad>>> = {
    ALTO: { ALTA: 'CRITICA', MEDIA: 'ALTA', BAJA: 'MEDIA' },
    MEDIO: { ALTA: 'ALTA', MEDIA: 'MEDIA', BAJA: 'BAJA' },
    BAJO: { ALTA: 'MEDIA', MEDIA: 'BAJA', BAJA: 'BAJA' },
};

export interface Clasificacion {
    tipo: TipoTicket;
    impacto: Impacto | null;
    urgencia: Urgencia | null;
    prioridad: Prioridad;
}

export function clasificar(
    datos: { tipo: TipoTicket; impacto?: Impacto | undefined; urgencia?: Urgencia | undefined },
    prioridadServicio: Prioridad | null
): Clasificacion {
    if (datos.tipo === TipoTicket.SOLICITUD) {
        // La prioridad de una solicitud la define su servicio del catálogo
        if (!prioridadServicio) throw new InvalidStateError('Una solicitud requiere un servicio del catálogo');
        return { tipo: datos.tipo, impacto: null, urgencia: null, prioridad: prioridadServicio };
    }
    if (!datos.impacto || !datos.urgencia) {
        throw new InvalidStateError('Un incidente requiere impacto y urgencia');
    }
    return {
        tipo: datos.tipo,
        impacto: datos.impacto,
        urgencia: datos.urgencia,
        prioridad: MATRIZ_PRIORIDAD[datos.impacto][datos.urgencia],
    };
}
