// web/src/utils/notificacionVisual.tsx
import type { ReactNode } from 'react';
import { Mails, CheckCircle2, AlertTriangle, XCircle, UserCheck, Clock, Wrench } from 'lucide-react';
import type { TipoNotificacion } from '../config/socketEvents';

export type CategoriaVisual = 'info' | 'success' | 'warning' | 'error';

interface ConfigVisual {
    categoria: CategoriaVisual;
    icono: ReactNode;
}

// Mapeo explícito y exhaustivo: cada valor del enum de dominio se traduce
// a un ícono + categoría semántica. El tipo `Record<TipoNotificacion, ...>`
// obliga a TypeScript a exigir las 7 claves — si agregas un valor al enum
// de Prisma y olvidas mapearlo aquí, el build falla en vez de caer en un
// fallback silencioso en producción.
const CONFIG_POR_TIPO: Record<TipoNotificacion, ConfigVisual> = {
    CREACION_TICKET: {
        categoria: 'info',
        icono: <Mails className="h-4 w-4 text-blue-500 shrink-0" />,
    },
    ASIGNACION_TICKET: {
        categoria: 'info',
        icono: <UserCheck className="h-4 w-4 text-blue-500 shrink-0" />,
    },
    CAMBIO_ESTADO: {
        categoria: 'warning',
        icono: <Clock className="h-4 w-4 text-amber-500 shrink-0" />,
    },
    COMENTARIO_PUBLICO: {
        categoria: 'info',
        icono: <Mails className="h-4 w-4 text-blue-500 shrink-0" />,
    },
    RESOLUCION_TICKET: {
        categoria: 'success',
        icono: <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />,
    },
    CIERRE_TICKET: {
        categoria: 'success',
        icono: <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />,
    },
    MANTENIMIENTO_PROXIMO: {
        categoria: 'warning',
        icono: <AlertTriangle className="h-4 w-4 text-amber-500 shrink-0" />,
    },
    MANTENIMIENTO_ASIGNADO: {
        categoria: 'info',
        icono: <Wrench className="h-4 w-4 text-blue-500 shrink-0" />,
    },
    MANTENIMIENTO_COMPLETADO: {
        categoria: 'success',
        icono: <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />,
    },
};

// Fallback defensivo — solo se activa ante un valor desconocido en runtime
// (ej. datos antiguos en BD de un tipo ya removido del enum). No debería
// ocurrir en operación normal gracias al Record exhaustivo de arriba.
const CONFIG_DESCONOCIDA: ConfigVisual = {
    categoria: 'info',
    icono: <XCircle className="h-4 w-4 text-gray-400 shrink-0" />,
};

function esTipoNotificacionValido(tipo: string): tipo is TipoNotificacion {
    return tipo in CONFIG_POR_TIPO;
}

export function obtenerConfigVisual(tipo: string): ConfigVisual {
    return esTipoNotificacionValido(tipo) ? CONFIG_POR_TIPO[tipo] : CONFIG_DESCONOCIDA;
}