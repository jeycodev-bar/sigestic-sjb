// web/src/features/dashboard/lib/payloadGuards.ts
import type { EstadoTicket, Prioridad } from '../../tickets/api/tickets.api';
import type { EstadoActivo } from '../../inventario/api/inventario.api';
import { ETIQUETA_ESTADO, COLORES_ACTIVO, COLORES_PRIORIDAD } from '../constants';

// Type guards explícitos — necesarios porque el narrowing automático de
// `clave in objeto` sobre un `clave: string` genérico no siempre estrecha
// el tipo de la propia variable a las claves del objeto. Un predicado
// declarado (`valor is T`) elimina esa ambigüedad: TypeScript lo respeta
// de forma determinista en cualquier rama condicional donde se use.
export const esEstadoTicket = (valor: string): valor is EstadoTicket => valor in ETIQUETA_ESTADO;
export const esEstadoActivo = (valor: string): valor is EstadoActivo => valor in COLORES_ACTIVO;
export const esPrioridad = (valor: string): valor is Prioridad => valor in COLORES_PRIORIDAD;

/**
 * Extrae un campo de texto del `payload` que Recharts pasa a los callbacks
 * `shape`/`formatter`. Ese payload llega tipado como `any` en Recharts 3
 * (no propaga el genérico de `data` hasta ahí) — por eso lo tratamos como
 * `unknown` desde el primer punto de contacto y validamos su forma
 * explícitamente (typeof + in) antes de un único cast justificado, en vez
 * de arrastrar el `any` de Recharts a cada lugar que lo consume.
 */
export function campoDePayload(payload: unknown, campo: string): string | null {
    if (payload && typeof payload === 'object' && campo in payload) {
        return String((payload as Record<string, unknown>)[campo]);
    }
    return null;
}