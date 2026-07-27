// web/src/features/usuarios/hooks/useUsuarios.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { UsuariosAPI } from '../api/usuarios.api';
import type { FiltrosUsuario, CrearUsuarioDTO, ActualizarUsuarioDTO } from '../api/usuarios.api';

const USUARIOS_KEY = 'usuarios' as const;

export const useUsuarios = (filtros: FiltrosUsuario = {}) =>
    useQuery({
        queryKey: [USUARIOS_KEY, 'lista', filtros], //CONSISTENCIA DE CACHÉ: 'lista' aísla las consultas de colecciones
        queryFn: () => UsuariosAPI.getAll(filtros),
        placeholderData: (prev) => prev,
        staleTime: 1000 * 30, // 30 segundos de gracia para evitar spam al servidor
    });

export const useCrearUsuario = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: CrearUsuarioDTO) => UsuariosAPI.create(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [USUARIOS_KEY, 'lista'] }); //INVALIDACIÓN DIRIGIDA: Solo refresca los listados activos
            // También invalida el selector de técnicos en formularios
            queryClient.invalidateQueries({ queryKey: ['tecnicos'] });
        },
    });
};

export const useCambiarEstadoUsuario = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, activo }: { id: string; activo: boolean }) =>
            UsuariosAPI.cambiarEstado(id, activo),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [USUARIOS_KEY, 'lista'] });
            queryClient.invalidateQueries({ queryKey: ['tecnicos'] });
        },
    });
};

export const useActualizarUsuario = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({
            id,
            data,
        }: {
            id: string;
            data: ActualizarUsuarioDTO;
        }) => UsuariosAPI.actualizar(id, data),
        onSuccess: (respuesta) => {
            queryClient.invalidateQueries({ queryKey: [USUARIOS_KEY, 'lista'] });
            queryClient.invalidateQueries({ queryKey: ['tecnicos'] });

            // Si hay advertencia, se maneja en el componente que llama a la mutación
            // devolvemos la respuesta completa para que el componente la procese
            return respuesta;
        },
    });
};