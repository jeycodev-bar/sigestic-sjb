// web/src/features/inventario/hooks/useInventario.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { InventarioAPI } from '../api/inventario.api';
import type { FiltrosActivo, CrearActivoDTO, RegistrarTrasladoDTO } from '../api/inventario.api';
import type { EstadoActivo } from '../../../types';

export const INVENTARIO_KEY = 'inventario';

export const useActivos = (filtros: FiltrosActivo = {}) => {
    return useQuery({
        // 'lista' separa el caché de la lista del caché de detalle ('detalle', id)
        // Evita que invalidateQueries([INVENTARIO_KEY]) afecte los detalles abiertos
        queryKey: [INVENTARIO_KEY, 'lista', filtros],
        queryFn: () => InventarioAPI.obtenerTodos(filtros),
        placeholderData: (prev) => prev,
        staleTime: 1000 * 30,
    });
};

export const useActivoDetalle = (id: string) => {
    return useQuery({
        queryKey: [INVENTARIO_KEY, 'detalle', id],
        queryFn: () => InventarioAPI.obtenerPorId(id),
        enabled: !!id,
    });
};

export const useEstadisticasInventario = () => {
    return useQuery({
        queryKey: [INVENTARIO_KEY, 'estadisticas'],
        queryFn: InventarioAPI.getEstadisticas,
        staleTime: 1000 * 60 * 2, // 2 minutos — los KPIs no cambian tan seguido
    });
};

export const useCategoriasActivo = () => {
    return useQuery({
        queryKey: ['categorias-activo'],
        queryFn: InventarioAPI.getCategorias,
        staleTime: Infinity, // Las categorías casi nunca cambian
    });
};

export const useCrearActivo = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: CrearActivoDTO) => InventarioAPI.create(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [INVENTARIO_KEY] });
        },
    });
};

export const useActualizarActivo = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, data }: { id: string; data: Partial<CrearActivoDTO> }) =>
            InventarioAPI.update(id, data),
        onSuccess: (_, { id }) => {
            queryClient.invalidateQueries({ queryKey: [INVENTARIO_KEY] });
            queryClient.invalidateQueries({ queryKey: [INVENTARIO_KEY, 'detalle', id] });
        },
    });
};

export const useRegistrarTraslado = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ activoId, data }: { activoId: string; data: RegistrarTrasladoDTO }) =>
            InventarioAPI.registrarTraslado(activoId, data),
        onSuccess: (_, { activoId }) => {
            queryClient.invalidateQueries({ queryKey: [INVENTARIO_KEY] });
            queryClient.invalidateQueries({ queryKey: [INVENTARIO_KEY, 'detalle', activoId] });
        },
    });
};

// Agrega al archivo existente:
export const useUsuariosPorArea = (activoId: string) =>
    useQuery({
        queryKey: [INVENTARIO_KEY, 'usuarios-area', activoId],
        queryFn: () => InventarioAPI.getUsuariosPorArea(activoId),
        enabled: !!activoId,
        // Los usuarios del área cambian poco — 5 min de cache es correcto
        staleTime: 1000 * 60 * 5,
    });

export const useAsignarUsuario = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({
            activoId,
            usuarioId,
        }: {
            activoId: string;
            usuarioId: string | null;
        }) => InventarioAPI.asignarUsuario(activoId, usuarioId),
        onSuccess: (_, { activoId }) => {
            // Invalida la ficha del activo para mostrar el nuevo responsable
            queryClient.invalidateQueries({
                queryKey: [INVENTARIO_KEY, 'detalle', activoId],
            });
            // Invalida el listado para actualizar la columna de asignado
            queryClient.invalidateQueries({
                queryKey: [INVENTARIO_KEY],
            });
            // Invalida el selector de activos operativos
            queryClient.invalidateQueries({
                queryKey: ['activos-selector'],
            });
        },
    });
};

export const useCambiarEstadoActivo = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({
            activoId,
            estado,
            observaciones,
        }: {
            activoId: string;
            estado: EstadoActivo;
            observaciones?: string;
        }) => InventarioAPI.cambiarEstado(activoId, estado, observaciones),
        onSuccess: (_, { activoId }) => {
            queryClient.invalidateQueries({ queryKey: [INVENTARIO_KEY] });
            queryClient.invalidateQueries({
                queryKey: [INVENTARIO_KEY, 'detalle', activoId],
            });
        },
    });
};