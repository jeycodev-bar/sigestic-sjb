import type { RolUsuario } from '@sigetic/contratos';

export type { RolUsuario };
// web/src/types/index.ts

//-----------TIPOS PARA LA PAGINACIÓN
/**
 * Espejo exacto de la utilidad de paginación del backend.
 */
export interface PaginationMeta {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
}

/**
 * Contrato para respuestas paginadas (Listados).
 */
export interface PaginatedApiResponse<T> {
    success: boolean;
    data: T[];
    meta: {
        pagination: PaginationMeta;
    };
    error?: string;
}

/**
 * CONTRATO DE RESPUESTA GLOBAL (Unificado)
 * Patrón: Unión Discriminada + Genérico por defecto.
 */
export type ApiResponse<T = unknown> =
    | {
        success: true;
        data?: T;
        error?: never;
        mensaje?: string;
    }
    | {
        success: false;
        data?: never;
        error: string;
        mensaje?: string;
    };

//|---------------------------------------------------------------------|

/**
 * Único enum verdaderamente transversal: identidad de sesión (RBAC).
 * Todos los features lo consumen para control de acceso, pero ninguno
 * es "dueño" de sus reglas de negocio — a diferencia de Ticket, Activo,
 * Mantenimiento, etc., que sí tienen un feature responsable de su ciclo
 * de vida completo, RolUsuario no pertenece a ningún dominio transaccional.
 */
