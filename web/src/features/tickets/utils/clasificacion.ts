import type { CanalTicket, Impacto, TipoTicket, Urgencia } from '@sigetic/contratos';

// La prioridad la calcula la API; aquí solo están las preguntas en lenguaje llano.
export const TIPO_LABEL: Record<TipoTicket, string> = { INCIDENTE: 'Incidente', SOLICITUD: 'Solicitud' };

export const OPCIONES_IMPACTO: readonly { valor: Impacto; texto: string }[] = [
    { valor: 'BAJO', texto: 'Solo a una persona' },
    { valor: 'MEDIO', texto: 'A toda un área' },
    { valor: 'ALTO', texto: 'A toda la municipalidad o a la atención al ciudadano' },
];

export const OPCIONES_URGENCIA: readonly { valor: Urgencia; texto: string }[] = [
    { valor: 'BAJA', texto: 'Puede esperar' },
    { valor: 'MEDIA', texto: 'Se trabaja con dificultad' },
    { valor: 'ALTA', texto: 'No se puede trabajar' },
];

export const CANAL_LABEL: Record<CanalTicket, string> = {
    WEB: 'Web',
    TELEFONO: 'Teléfono',
    PRESENCIAL: 'Presencial',
};
