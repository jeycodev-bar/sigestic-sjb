// web/src/utils/api-pagination.util.ts
import type { AxiosInstance } from 'axios';
import type { PaginatedApiResponse, PaginationMeta } from '../types/index';

/**
 * Resultado normalizado que consumen los hooks/páginas: { data, pagination }.
 * Es el mismo shape para TODOS los módulos — tickets, activos, mantenimientos,
 * usuarios, etc. Así el Paginador y useFiltrosPaginados funcionan igual
 * en cualquier página nueva sin reescribir nada.
 */
export interface PaginatedResult<T> {
    data: T[];
    pagination: PaginationMeta;
}

/**
 * Serializa un objeto de filtros a querystring, omitiendo valores vacíos
 * (undefined, null, '') para no ensuciar la URL ni el queryKey de React Query.
 */
// export function buildQueryParams(filtros: Record<string, unknown>): string {
//     const params = new URLSearchParams();
//     Object.entries(filtros).forEach(([key, value]) => {
//         if (value !== undefined && value !== null && value !== '') {
//             params.append(key, String(value));
//         }
//     });
//     return params.toString();
// }
/**
 * Serializa un objeto de filtros a querystring, omitiendo valores vacíos
 * (undefined, null, '') para no ensuciar la URL ni el queryKey de React Query.
 *
 * El parámetro se tipa como `object` (no `Record<string, unknown>`):
 * las interfaces de filtros (FiltrosActivo, FiltrosUsuario, etc.) no
 * declaran index signature, y TS exige una para asignarlas a
 * `Record<string, unknown>` ("Index signature for type 'string' is
 * missing"). `object` es estructuralmente compatible con cualquier
 * interfaz sin exigir esa firma, y `Object.entries` ya tiene un
 * overload nativo que acepta `{}` — no se pierde type-safety real,
 * y se evita recurrir a `as any`/`as Record<...>` en cada llamada.
 */
export function buildQueryParams(filtros: object): string {
    const params = new URLSearchParams();
    Object.entries(filtros).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== '') {
            params.append(key, String(value));
        }
    });
    return params.toString();
}

/**
 * GET + normalización de una respuesta paginada del backend.
 * Valida el contrato `{ success, data, meta: { pagination } }` y lanza
 * un error explícito si el backend responde algo distinto — preferible
 * a dejar que un `undefined` silencioso rompa la UI más abajo.
 *
 * Uso:
 *   fetchPaginated<Activo>(api, `/activos?${buildQueryParams(filtros)}`, 'activos')
 */
export async function fetchPaginated<T>(
    api: AxiosInstance,
    url: string,
    nombreRecurso: string
): Promise<PaginatedResult<T>> {
    const { data: response } = await api.get<PaginatedApiResponse<T>>(url);

    if (!response.success || !response.data || !response.meta?.pagination) {
        throw new Error(
            response.error || `Violación de contrato en obtención de ${nombreRecurso}.`
        );
    }

    return {
        data: response.data,
        pagination: response.meta.pagination,
    };
}