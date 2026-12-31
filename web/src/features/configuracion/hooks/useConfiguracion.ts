// web/src/features/configuracion/hooks/useConfiguracion.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ConfiguracionAPI } from '../api/configuracion.api';
import type {
    CrearAreaDTO,
    CrearCategoriaActivoDTO,
    CrearCategoriaProblemaDTO,
} from '../api/configuracion.api';

const KEYS = {
    areas: ['config-areas'] as const,
    categoriasActivo: ['config-categorias-activo'] as const,
    categoriasProblema: ['config-categorias-problema'] as const,
} as const;

// ── Áreas ─────────────────────────────────────────────────────────────────────
export const useAreas = () =>
    useQuery({ queryKey: KEYS.areas, queryFn: ConfiguracionAPI.getAreas });

export const useCrearArea = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (data: CrearAreaDTO) => ConfiguracionAPI.crearArea(data),
        onSuccess: () => {
            void qc.invalidateQueries({ queryKey: KEYS.areas });
            // Invalidar el selector de áreas en formularios
            void qc.invalidateQueries({ queryKey: ['areas'] });
        },
    });
};

export const useActualizarArea = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ id, data }: { id: string; data: Partial<CrearAreaDTO> }) =>
            ConfiguracionAPI.actualizarArea(id, data),
        onSuccess: () => {
            void qc.invalidateQueries({ queryKey: KEYS.areas });
            void qc.invalidateQueries({ queryKey: ['areas'] });
        },
    });
};

export const useCambiarEstadoArea = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ id, activo }: { id: string; activo: boolean }) =>
            ConfiguracionAPI.cambiarEstadoArea(id, activo),
        onSuccess: () => {
            void qc.invalidateQueries({ queryKey: KEYS.areas });
            void qc.invalidateQueries({ queryKey: ['areas'] });
        },
    });
};

// ── Categorías de activos ─────────────────────────────────────────────────────
export const useCategoriasActivo = () =>
    useQuery({
        queryKey: KEYS.categoriasActivo,
        queryFn: ConfiguracionAPI.getCategoriasActivo,
    });

export const useCrearCategoriaActivo = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (data: CrearCategoriaActivoDTO) =>
            ConfiguracionAPI.crearCategoriaActivo(data),
        onSuccess: () => {
            void qc.invalidateQueries({ queryKey: KEYS.categoriasActivo });
            void qc.invalidateQueries({ queryKey: ['categorias-activo'] });
        },
    });
};

export const useActualizarCategoriaActivo = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({
            id, data,
        }: { id: string; data: Partial<CrearCategoriaActivoDTO> }) =>
            ConfiguracionAPI.actualizarCategoriaActivo(id, data),
        onSuccess: () => {
            void qc.invalidateQueries({ queryKey: KEYS.categoriasActivo });
            void qc.invalidateQueries({ queryKey: ['categorias-activo'] });
        },
    });
};

export const useCambiarEstadoCategoriaActivo = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ id, activo }: { id: string; activo: boolean }) =>
            ConfiguracionAPI.cambiarEstadoCategoriaActivo(id, activo),
        onSuccess: () => {
            void qc.invalidateQueries({ queryKey: KEYS.categoriasActivo });
            void qc.invalidateQueries({ queryKey: ['categorias-activo'] });
        },
    });
};

// ── Categorías de problemas ───────────────────────────────────────────────────
export const useCategoriasProblema = () =>
    useQuery({
        queryKey: KEYS.categoriasProblema,
        queryFn: ConfiguracionAPI.getCategoriasProblema,
    });

export const useCrearCategoriaProblema = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: (data: CrearCategoriaProblemaDTO) =>
            ConfiguracionAPI.crearCategoriaProblema(data),
        onSuccess: () => {
            void qc.invalidateQueries({ queryKey: KEYS.categoriasProblema });
            void qc.invalidateQueries({ queryKey: ['categorias-problema'] });
            // Los servicios muestran y dependen de su categoría
            void qc.invalidateQueries({ queryKey: ['config-servicios'] });
            void qc.invalidateQueries({ queryKey: ['catalogo-servicios'] });
        },
    });
};

export const useActualizarCategoriaProblema = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({
            id, data,
        }: { id: string; data: Partial<CrearCategoriaProblemaDTO> }) =>
            ConfiguracionAPI.actualizarCategoriaProblema(id, data),
        onSuccess: () => {
            void qc.invalidateQueries({ queryKey: KEYS.categoriasProblema });
            void qc.invalidateQueries({ queryKey: ['categorias-problema'] });
            // Los servicios muestran y dependen de su categoría
            void qc.invalidateQueries({ queryKey: ['config-servicios'] });
            void qc.invalidateQueries({ queryKey: ['catalogo-servicios'] });
        },
    });
};

export const useCambiarEstadoCategoriaProblema = () => {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: ({ id, activo }: { id: string; activo: boolean }) =>
            ConfiguracionAPI.cambiarEstadoCategoriaProblema(id, activo),
        onSuccess: () => {
            void qc.invalidateQueries({ queryKey: KEYS.categoriasProblema });
            void qc.invalidateQueries({ queryKey: ['categorias-problema'] });
            // Los servicios muestran y dependen de su categoría
            void qc.invalidateQueries({ queryKey: ['config-servicios'] });
            void qc.invalidateQueries({ queryKey: ['catalogo-servicios'] });
        },
    });
};