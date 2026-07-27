// // web/src/features/tickets/api/tickets.api.ts
// import { api } from '../../../config/axios';
// import type { ApiResponse, Ticket, Prioridad, EstadoTicket } from '../../../types';

// // ── DTOs de entrada ───────────────────────────────────────────────────────────
// export interface CreateTicketDTO {
//     titulo: string;
//     descripcion: string;
//     prioridad: Prioridad;
//     categoria_id: string;
//     area_id: string;
//     activo_id?: string;
// }

// // ── Tipos de respuesta del detalle ────────────────────────────────────────────
// export interface SeguimientoTicket {
//     id: string;
//     tipo_accion: string;
//     comentario: string | null;
//     estado_anterior: string | null;
//     estado_nuevo: string | null;
//     es_publico: boolean;
//     fecha: string;
//     usuario: {
//         id: string;
//         nombre: string;
//         rol: string;
//     };
// }

// export interface AdjuntoTicket {
//     id: string;
//     nombre_archivo: string;
//     ruta: string;
//     tipo_mime: string;
//     tamanio_bytes: number;
//     fecha_subida: string;
// }

// export interface EvaluacionTicket {
//     id: string;
//     calificacion: number;
//     comentario: string | null;
//     fecha: string;
// }

// // Tipo del activo tal como lo devuelve el endpoint de detalle del ticket
// // Es un subconjunto de Activo — solo los campos que el ticket incluye
// export interface ActivoEnTicket {
//     id: string;
//     codigo_patrimonial: string;
//     marca: string;
//     modelo: string;
//     estado: string;
//     area: { nombre: string } | null;
// }

// // TicketDetalle omite el campo 'activo' de Ticket y lo redefine con el tipo correcto.
// // Esto evita el conflicto de tipos entre Activo (completo) y ActivoEnTicket (parcial).
// export interface TicketDetalle extends Omit<Ticket, 'activo'> {
//     activo: ActivoEnTicket | null;
//     seguimientos: SeguimientoTicket[];
//     adjuntos: AdjuntoTicket[];
//     evaluacion: EvaluacionTicket | null;
// }

// // ── Respuesta de vincular activo ──────────────────────────────────────────────
// export interface VincularActivoResponse {
//     ticket: Ticket;
//     advertencia: string | null;
// }

// // Agrega tipos de filtros (para filtros y paginación):
// export interface FiltrosTicketFrontend {
//     page?: number;
//     limit?: number;
//     busqueda?: string;
//     estado?: EstadoTicket;
//     prioridad?: string;
//     area_id?: string;
//     tecnico_id?: string;
// }

// export interface PaginationMeta {
//     total: number;
//     page: number;
//     limit: number;
//     totalPages: number;
// }

// export interface ResultadoPaginado<T> {
//     data: T[];
//     pagination: PaginationMeta;
// }

// // Respuesta del backend para endpoints paginados de tickets
// // El backend devuelve { success, data: [...], pagination: {...} }
// type RespuestaTicketsPaginada = ApiResponse<Ticket[]> & {
//     pagination: PaginationMeta;
// };

// // ── API ───────────────────────────────────────────────────────────────────────
// export const TicketsAPI = {
//     // getAll: async (): Promise<Ticket[]> => {
//     //     const response = await api.get<ApiResponse<Ticket[]>>('/tickets');
//     //     return response.data.data ?? [];
//     // },

//     // Actualiza getAll:
//     getAll: async (
//         filtros: FiltrosTicketFrontend = {}
//     ): Promise<ResultadoPaginado<Ticket>> => {
//         const params = new URLSearchParams();
//         (Object.entries(filtros) as [string, unknown][]).forEach(([k, v]) => {
//             if (v !== undefined && v !== '') params.append(k, String(v));
//         });

//         const response = await api.get<RespuestaTicketsPaginada>(
//             `/tickets?${params.toString()}`
//         );

//         return {
//             data: response.data.data ?? [],
//             pagination: response.data.pagination ?? {
//                 total: 0, page: 1, limit: 20, totalPages: 1,
//             },
//         };
//     },

//     getById: async (id: string): Promise<TicketDetalle> => {
//         const response = await api.get<ApiResponse<TicketDetalle>>(`/tickets/${id}`);
//         if (!response.data.data) throw new Error('Ticket no encontrado');
//         return response.data.data;
//     },

//     create: async (data: CreateTicketDTO): Promise<Ticket> => {
//         const response = await api.post<ApiResponse<Ticket>>('/tickets', data);
//         if (!response.data.data) throw new Error('No se recibió el ticket creado');
//         return response.data.data;
//     },

//     tomarTicket: async (id: string): Promise<Ticket> => {
//         const response = await api.patch<ApiResponse<Ticket>>(`/tickets/${id}/tomar`);
//         if (!response.data.success) throw new Error(response.data.error);
//         return response.data.data as Ticket;
//     },

//     asignarTecnico: async (params: {
//         id: string;
//         tecnico_id: string;
//     }): Promise<Ticket> => {
//         const response = await api.patch<ApiResponse<Ticket>>(
//             `/tickets/${params.id}/asignar`,
//             { tecnico_id: params.tecnico_id }
//         );
//         if (!response.data.success) throw new Error(response.data.error);
//         return response.data.data as Ticket;
//     },

//     iniciarTrabajo: async (id: string): Promise<Ticket> => {
//         const response = await api.patch<ApiResponse<Ticket>>(`/tickets/${id}/iniciar`);
//         if (!response.data.success) throw new Error(response.data.error);
//         return response.data.data as Ticket;
//     },

//     ponerEnEspera: async (params: {
//         id: string;
//         motivo: string;
//     }): Promise<Ticket> => {
//         const response = await api.patch<ApiResponse<Ticket>>(
//             `/tickets/${params.id}/espera`,
//             { motivo: params.motivo }
//         );
//         if (!response.data.success) throw new Error(response.data.error);
//         return response.data.data as Ticket;
//     },

//     reanudar: async (id: string): Promise<Ticket> => {
//         const response = await api.patch<ApiResponse<Ticket>>(`/tickets/${id}/reanudar`);
//         if (!response.data.success) throw new Error(response.data.error);
//         return response.data.data as Ticket;
//     },

//     resolverTicket: async (params: {
//         id: string;
//         solucion_aplicada: string;
//     }): Promise<Ticket> => {
//         const response = await api.patch<ApiResponse<Ticket>>(
//             `/tickets/${params.id}/resolver`,
//             // Solo enviamos la solución — el tiempo lo calcula el backend
//             { solucion_aplicada: params.solucion_aplicada }
//         );
//         if (!response.data.success) throw new Error(response.data.error);
//         return response.data.data as Ticket;
//     },

//     cerrarYEvaluar: async (params: {
//         id: string;
//         calificacion: number;
//         comentario?: string;
//     }) => {
//         const response = await api.patch(
//             `/tickets/${params.id}/cerrar`,
//             {
//                 calificacion: params.calificacion,
//                 comentario: params.comentario,
//             }
//         );
//         if (!response.data.success) throw new Error(response.data.error);
//         return response.data.data;
//     },

//     cancelar: async (params: {
//         id: string;
//         motivo: string;
//     }): Promise<Ticket> => {
//         const response = await api.patch<ApiResponse<Ticket>>(
//             `/tickets/${params.id}/cancelar`,
//             { motivo: params.motivo }
//         );
//         if (!response.data.success) throw new Error(response.data.error);
//         return response.data.data as Ticket;
//     },

//     agregarComentario: async (params: {
//         id: string;
//         comentario: string;
//         es_publico: boolean;
//     }) => {
//         const response = await api.post(
//             `/tickets/${params.id}/comentarios`,
//             {
//                 comentario: params.comentario,
//                 es_publico: params.es_publico,
//             }
//         );
//         if (!response.data.success) throw new Error(response.data.error);
//         return response.data.data;
//     },

//     vincularActivo: async (params: {
//         ticketId: string;
//         activoId: string | null;
//     }): Promise<VincularActivoResponse> => {
//         const response = await api.patch<ApiResponse<VincularActivoResponse>>(
//             `/tickets/${params.ticketId}/activo`,
//             { activo_id: params.activoId }
//         );
//         if (!response.data.data) throw new Error('Error al vincular el activo');
//         return response.data.data;
//     },
// };






// web/src/features/tickets/api/tickets.api.ts
import { api } from '../../../config/axios';
import type { ApiResponse, Ticket, Prioridad } from '../../../types';

// ── DTOs y Tipos de detalle ───────────────────────────────────────────────────
export interface CreateTicketDTO {
    titulo: string;
    descripcion: string;
    prioridad: Prioridad;
    categoria_id: string;
    area_id: string;
    activo_id?: string;
}

export interface SeguimientoTicket {
    id: string;
    tipo_accion: string;
    comentario: string | null;
    estado_anterior: string | null;
    estado_nuevo: string | null;
    es_publico: boolean;
    fecha: string;
    usuario: {
        id: string;
        nombre: string;
        rol: string;
    };
}

export interface AdjuntoTicket {
    id: string;
    nombre_archivo: string;
    ruta: string;
    tipo_mime: string;
    tamanio_bytes: number;
    fecha_subida: string;
}

export interface EvaluacionTicket {
    id: string;
    calificacion: number;
    comentario: string | null;
    fecha: string;
}

export interface ActivoEnTicket {
    id: string;
    codigo_patrimonial: string;
    marca: string;
    modelo: string;
    estado: string;
    area: { nombre: string } | null;
}

export interface TicketDetalle extends Omit<Ticket, 'activo'> {
    activo: ActivoEnTicket | null;
    seguimientos: SeguimientoTicket[];
    adjuntos: AdjuntoTicket[];
    evaluacion: EvaluacionTicket | null;
}

export interface VincularActivoResponse {
    ticket: Ticket;
    advertencia: string | null;
}

// ── Tipos de filtros y paginación ─────────────────────────────────────────────
export type EstadoTicketStr =
    | 'PENDIENTE' | 'ASIGNADO' | 'EN_PROGRESO'
    | 'EN_ESPERA' | 'RESUELTO' | 'CERRADO' | 'CANCELADO';

export interface FiltrosTicketFrontend {
    page?: number;
    limit?: number;
    busqueda?: string;
    estado?: EstadoTicketStr | ''; // Permite string vacío para "Todos"
    prioridad?: Prioridad;
    area_id?: string;
    tecnico_id?: string;
}

export interface PaginationMeta {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

export interface ResultadoPaginado<T> {
    data: T[];
    pagination: PaginationMeta;
}

// Respuesta del backend para endpoints paginados de tickets
type RespuestaTicketsPaginada = ApiResponse<Ticket[]> & {
    pagination: PaginationMeta;
};

// ── API ───────────────────────────────────────────────────────────────────────
export const TicketsAPI = {
    getAll: async (
        filtros: FiltrosTicketFrontend = {}
    ): Promise<ResultadoPaginado<Ticket>> => {
        const params = new URLSearchParams();
        (Object.entries(filtros) as [string, unknown][]).forEach(([k, v]) => {
            if (v !== undefined && v !== '') params.append(k, String(v));
        });

        const response = await api.get<RespuestaTicketsPaginada>(
            `/tickets?${params.toString()}`
        );

        return {
            data: response.data.data ?? [],
            pagination: response.data.pagination ?? {
                total: 0, page: 1, limit: 20, totalPages: 1,
            },
        };
    },

    getById: async (id: string): Promise<TicketDetalle> => {
        const response = await api.get<ApiResponse<TicketDetalle>>(`/tickets/${id}`);
        if (!response.data.data) throw new Error('Ticket no encontrado');
        return response.data.data;
    },

    create: async (data: CreateTicketDTO): Promise<Ticket> => {
        const response = await api.post<ApiResponse<Ticket>>('/tickets', data);
        if (!response.data.data) throw new Error('No se recibió el ticket creado');
        return response.data.data;
    },

    tomarTicket: async (id: string): Promise<Ticket> => {
        const response = await api.patch<ApiResponse<Ticket>>(`/tickets/${id}/tomar`);
        if (!response.data.success) throw new Error(response.data.error || 'Error al tomar ticket');
        return response.data.data as Ticket;
    },

    asignarTecnico: async (params: {
        id: string;
        tecnico_id: string;
    }): Promise<Ticket> => {
        const response = await api.patch<ApiResponse<Ticket>>(
            `/tickets/${params.id}/asignar`,
            { tecnico_id: params.tecnico_id }
        );
        if (!response.data.success) throw new Error(response.data.error || 'Error al asignar');
        return response.data.data as Ticket;
    },

    iniciarTrabajo: async (id: string): Promise<Ticket> => {
        const response = await api.patch<ApiResponse<Ticket>>(`/tickets/${id}/iniciar`);
        if (!response.data.success) throw new Error(response.data.error || 'Error al iniciar');
        return response.data.data as Ticket;
    },

    ponerEnEspera: async (params: {
        id: string;
        motivo: string;
    }): Promise<Ticket> => {
        const response = await api.patch<ApiResponse<Ticket>>(
            `/tickets/${params.id}/espera`,
            { motivo: params.motivo }
        );
        if (!response.data.success) throw new Error(response.data.error || 'Error al poner en espera');
        return response.data.data as Ticket;
    },

    reanudar: async (id: string): Promise<Ticket> => {
        const response = await api.patch<ApiResponse<Ticket>>(`/tickets/${id}/reanudar`);
        if (!response.data.success) throw new Error(response.data.error || 'Error al reanudar');
        return response.data.data as Ticket;
    },

    resolverTicket: async (params: {
        id: string;
        solucion_aplicada: string;
    }): Promise<Ticket> => {
        const response = await api.patch<ApiResponse<Ticket>>(
            `/tickets/${params.id}/resolver`,
            { solucion_aplicada: params.solucion_aplicada }
        );
        if (!response.data.success) throw new Error(response.data.error || 'Error al resolver');
        return response.data.data as Ticket;
    },

    cerrarYEvaluar: async (params: {
        id: string;
        calificacion: number;
        comentario?: string;
    }) => {
        const response = await api.patch<ApiResponse<Ticket>>(
            `/tickets/${params.id}/cerrar`,
            { calificacion: params.calificacion, comentario: params.comentario }
        );
        if (!response.data.success) throw new Error(response.data.error || 'Error al cerrar');
        return response.data.data;
    },

    cancelar: async (params: {
        id: string;
        motivo: string;
    }): Promise<Ticket> => {
        const response = await api.patch<ApiResponse<Ticket>>(
            `/tickets/${params.id}/cancelar`,
            { motivo: params.motivo }
        );
        if (!response.data.success) throw new Error(response.data.error || 'Error al cancelar');
        return response.data.data as Ticket;
    },

    agregarComentario: async (params: {
        id: string;
        comentario: string;
        es_publico: boolean;
    }) => {
        const response = await api.post<ApiResponse<SeguimientoTicket>>(
            `/tickets/${params.id}/comentarios`,
            { comentario: params.comentario, es_publico: params.es_publico }
        );
        if (!response.data.success) throw new Error(response.data.error || 'Error al comentar');
        return response.data.data;
    },

    vincularActivo: async (params: {
        ticketId: string;
        activoId: string | null;
    }): Promise<VincularActivoResponse> => {
        const response = await api.patch<ApiResponse<VincularActivoResponse>>(
            `/tickets/${params.ticketId}/activo`,
            { activo_id: params.activoId }
        );
        if (!response.data.success || !response.data.data) {
            throw new Error(response.data.error || 'Error al vincular el activo');
        }
        return response.data.data;
    },
};