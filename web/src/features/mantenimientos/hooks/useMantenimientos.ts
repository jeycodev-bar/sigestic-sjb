// web/src/features/mantenimientos/hooks/useMantenimientos.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MantenimientoAPI } from '../api/mantenimiento.api';
import type { FiltrosMantenimiento, CrearMantenimientoDTO, CambiarEstadoDTO } from '../api/mantenimiento.api';

export const MANTENIMIENTO_KEY = 'mantenimientos' as const;

export const useMantenimientos = (filtros: FiltrosMantenimiento = {}) => {
    return useQuery({
        // 'lista' separa el caché de listado del caché de detalle y de próximos
        queryKey: [MANTENIMIENTO_KEY, 'lista', filtros],
        queryFn: () => MantenimientoAPI.getAll(filtros),
        placeholderData: (prev) => prev,
        staleTime: 1000 * 30,
    });
};

export const useMantenimientoDetalle = (id: string) => {
    return useQuery({
        queryKey: [MANTENIMIENTO_KEY, 'detalle', id],
        queryFn: () => MantenimientoAPI.getById(id),
        enabled: !!id,
        staleTime: 1000 * 30,
    });
};

export const useProximosMantenimientos = (dias: number = 7) => {
    return useQuery({
        queryKey: [MANTENIMIENTO_KEY, 'proximos', dias],
        queryFn: () => MantenimientoAPI.getProximos(dias),
        staleTime: 1000 * 60 * 5,
    });
};

export const useCrearMantenimiento = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: CrearMantenimientoDTO) => MantenimientoAPI.create(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [MANTENIMIENTO_KEY] });
        },
    });
};

export const useCambiarEstadoMantenimiento = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, data }: { id: string; data: CambiarEstadoDTO }) =>
            MantenimientoAPI.cambiarEstado(id, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [MANTENIMIENTO_KEY] });
        },
    });
};