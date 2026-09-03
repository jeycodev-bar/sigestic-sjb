// web/src/features/catalogos/hooks/useCatalogos.ts
import { useQuery } from '@tanstack/react-query';
import { CatalogosAPI } from '../api/catalogos.api';
import type { ActivoSelector } from '../api/catalogos.api';
// import type { ActivoMio } from '../api/catalogos.api';

import { useMemo } from 'react';

export const useActivosSelector = (enabled = true) =>
    useQuery({
        queryKey: ['activos-selector'],
        queryFn: CatalogosAPI.getActivosSelector,
        staleTime: 1000 * 60 * 5, // 5 minutos — los activos no cambian tan seguido
        enabled,
    });

// Hook derivado: filtra en memoria según el área seleccionada
// Se recalcula solo cuando cambia area_id o la lista base
export const useActivosPorArea = (
    activos: ActivoSelector[],
    area_id: string | undefined
): ActivoSelector[] =>
    useMemo(
        () => (area_id ? activos.filter((a) => a.area_id === area_id) : []),
        [activos, area_id]
    );

export const useAreas = () =>
    useQuery({
        queryKey: ['areas'],
        queryFn: CatalogosAPI.getAreas,
        staleTime: Infinity, // Las áreas casi nunca cambian
    });

export const useCategoriasProblema = () =>
    useQuery({
        queryKey: ['categorias-problema'],
        queryFn: CatalogosAPI.getCategoriasProblema,
        staleTime: Infinity,
    });

// export const useMisActivos = () =>
//     useQuery({
//         queryKey: ['mis-activos'],
//         queryFn: CatalogosAPI.getMisActivos,
//         staleTime: 1000 * 60 * 5,
//     });
export const useMisActivos = () =>
    useQuery({
        queryKey: ['mis-activos'],
        queryFn: CatalogosAPI.getMisActivos,
        staleTime: 1000 * 60 * 5,
    });

// export const useTecnicos = () =>
//     useQuery({
//         queryKey: ['tecnicos'],
//         queryFn: CatalogosAPI.getTecnicos,
//         staleTime: 1000 * 60 * 5,
//     });
// web/src/features/catalogos/hooks/useCatalogos.ts
export const useTecnicos = (enabled = true) =>  //SOLUCIONAR EL BUG DE FETCH PARA SOLICITANTE (CHANGE 1)
    useQuery({
        queryKey: ['tecnicos'],
        queryFn: CatalogosAPI.getTecnicos,
        staleTime: 1000 * 60 * 5,
        enabled,
    });