// web/src/features/inventario/api/inventario.api.ts
import { api } from '../../../config/axios';
import { buildQueryParams, fetchPaginated } from '../../../utils/api-pagination.util';
import type { PaginatedResult } from '../../../utils/api-pagination.util';
import type { ApiResponse } from '../../../types';

// inventario -> tickets e inventario -> mantenimientos son dependencias de
// una sola dirección (ninguno de los dos depende de inventario) — seguras,
// sin ciclo. Solo se importan los tipos de enum reales para las proyecciones
// de historial, que sí necesitan reflejar el dominio con precisión.
import type { EstadoTicket, Prioridad } from '../../tickets/api/tickets.api';
import type { TipoMantenimiento, EstadoMantenimiento } from '../../mantenimientos/api/mantenimiento.api';

// inventario es el dueño de estas entidades. Cualquier otro feature
// (catalogos, dashboard) las importa desde aquí.
export type EstadoActivo = 'OPERATIVO' | 'EN_MANTENIMIENTO' | 'DE_BAJA' | 'EN_ALMACEN';

export interface Activo {
    id: string;
    codigo_patrimonial: string;
    nombre: string | null;
    marca: string;
    modelo: string;
    numero_serie?: string | null;
    direccion_ip?: string | null;
    estado: EstadoActivo;
    fecha_adquisicion?: string | null;
    valor_compra: number | null;
    observaciones: string | null;

    categoria_id: string;
    categoria?: { id: string; nombre: string };
    area_id: string;
    area?: { id: string; nombre: string };
    usuario_asignado_id: string | null;
    usuario_asignado?: { id: string; nombre: string; email: string } | null;
}

export interface CategoriaActivo {
    id: string;
    nombre: string;
}

export interface Traslado {
    id: string;
    fecha_traslado: string;
    motivo: string;
    origen_area: { nombre: string };
    destino_area: { nombre: string };
    usuario_autoriza: { nombre: string };
}

export interface TicketResumen {
    id: string;
    numero_ticket: string;
    titulo: string;
    estado: EstadoTicket;
    prioridad: Prioridad;
    fecha_creacion: string;
    solicitante: { nombre: string };
    tecnico: { nombre: string } | null;
}

export interface MantenimientoResumen {
    id: string;
    tipo: TipoMantenimiento;
    estado: EstadoMantenimiento;
    fecha_programada: string;
    fecha_realizada: string | null;
    tecnico: { nombre: string };
}

export interface ActivoDetalle extends Activo {
    tickets: TicketResumen[];
    mantenimientos: MantenimientoResumen[];
    traslados: Traslado[];
    imagen_url?: string | null;
    _count: {
        tickets: number;
        mantenimientos: number;
    };
}

export interface EstadisticasInventario {
    totalActivos: number;
    porEstado: { estado: EstadoActivo; cantidad: number }[];
    porCategoria: { categoria: string; cantidad: number }[];
}

export interface FiltrosActivo {
    categoria_id?: string;
    area_id?: string;
    estado?: EstadoActivo;
    busqueda?: string;
    page?: number;
    limit?: number;
}

export interface CrearActivoDTO {
    codigo_patrimonial: string;
    nombre?: string;
    marca: string;
    modelo: string;
    numero_serie?: string;
    direccion_ip?: string | null; // null permite liberar la IP en update (Partial<CrearActivoDTO>)
    estado: EstadoActivo;
    fecha_adquisicion?: string;
    valor_compra?: number;
    observaciones?: string;
    categoria_id: string;
    area_id: string;
    usuario_asignado_id?: string;
}

export interface RegistrarTrasladoDTO {
    destino_area_id: string;
    motivo: string;
}

// Forma real de la respuesta del backend (ActivoService.registrarTraslado
// devuelve { activo, traslado } en una sola transacción).
export interface RespuestaTraslado {
    activo: Activo;
    traslado: Traslado;
}

export interface UsuarioDelArea {
    id: string;
    nombre: string;
    email: string;
    rol: string;
}

export interface RespuestaAsignacion {
    activo: Activo;
    advertencia: string | null;
}

export const InventarioAPI = {
    obtenerTodos: async (filtros: FiltrosActivo = {}): Promise<PaginatedResult<Activo>> => {
        const query = buildQueryParams(filtros);
        return fetchPaginated<Activo>(api, `/activos?${query}`, 'activos');
    },

    obtenerPorId: async (id: string): Promise<ActivoDetalle> => {
        const response = await api.get<{ success: boolean; data: ActivoDetalle }>(`/activos/${id}`);
        return response.data.data;
    },

    create: async (data: CrearActivoDTO): Promise<Activo> => {
        const response = await api.post<{ success: boolean; data: Activo }>('/activos', data);
        return response.data.data;
    },

    update: async (id: string, data: Partial<CrearActivoDTO>): Promise<Activo> => {
        const response = await api.patch<{ success: boolean; data: Activo }>(`/activos/${id}`, data);
        return response.data.data;
    },

    registrarTraslado: async (
        activoId: string,
        data: RegistrarTrasladoDTO
    ): Promise<RespuestaTraslado> => {
        const response = await api.post<ApiResponse<RespuestaTraslado>>(
            `/activos/${activoId}/traslado`,
            data
        );
        if (!response.data.data) throw new Error(response.data.error ?? 'Error al registrar el traslado');
        return response.data.data;
    },

    getEstadisticas: async (): Promise<EstadisticasInventario> => {
        const response = await api.get<{ success: boolean; data: EstadisticasInventario }>(
            '/activos/estadisticas'
        );
        return response.data.data;
    },

    getCategorias: async (): Promise<CategoriaActivo[]> => {
        const response = await api.get<{ success: boolean; data: CategoriaActivo[] }>(
            '/activos/categorias'
        );
        return response.data.data;
    },

    getUsuariosPorArea: async (activoId: string): Promise<UsuarioDelArea[]> => {
        const response = await api.get<ApiResponse<UsuarioDelArea[]>>(
            `/activos/${activoId}/usuarios-area`
        );
        return response.data.data ?? [];
    },

    asignarUsuario: async (
        activoId: string,
        usuarioId: string | null
    ): Promise<RespuestaAsignacion> => {
        const response = await api.patch<ApiResponse<RespuestaAsignacion>>(
            `/activos/${activoId}/asignar`,
            { usuario_id: usuarioId }
        );
        if (!response.data.data) throw new Error(response.data.error ?? 'Error al asignar el usuario');
        return response.data.data;
    },

    cambiarEstado: async (
        activoId: string,
        estado: EstadoActivo,
        observaciones?: string
    ): Promise<Activo> => {
        const response = await api.patch<ApiResponse<Activo>>(
            `/activos/${activoId}/estado`,
            { estado, observaciones }
        );
        if (!response.data.data) throw new Error(response.data.error ?? 'Error al cambiar el estado');
        return response.data.data;
    },
};