// web/src/features/usuarios/hooks/useUsuarios.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { UsuariosAPI } from '../api/usuarios.api';
import type { FiltrosUsuario, CrearUsuarioDTO, ActualizarUsuarioDTO } from '../api/usuarios.api';

const USUARIOS_KEY = 'usuarios' as const;

export const useUsuarios = (filtros: FiltrosUsuario = {}) =>
    useQuery({
        queryKey: [USUARIOS_KEY, 'lista', filtros],
        queryFn: () => UsuariosAPI.obtenerTodos(filtros),
        placeholderData: (prev) => prev,
        staleTime: 1000 * 30,
    });

export const useCrearUsuario = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: CrearUsuarioDTO) => UsuariosAPI.crear(data),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: [USUARIOS_KEY, 'lista'] });
            void queryClient.invalidateQueries({ queryKey: ['tecnicos'] });
        },
    });
};

export const useCambiarEstadoUsuario = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, activo }: { id: string; activo: boolean }) =>
            UsuariosAPI.cambiarEstado(id, activo),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: [USUARIOS_KEY, 'lista'] });
            void queryClient.invalidateQueries({ queryKey: ['tecnicos'] });
        },
    });
};

export const useActualizarUsuario = () => {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ id, data }: { id: string; data: ActualizarUsuarioDTO }) =>
            UsuariosAPI.actualizar(id, data),
        onSuccess: () => {
            // El componente que llama .mutate() ya recibe ActualizarUsuarioResponse
            // completo (con advertencia y activosAfectados) en su propio onSuccess —
            // no hace falta reenviarlo desde acá.
            void queryClient.invalidateQueries({ queryKey: [USUARIOS_KEY, 'lista'] });
            void queryClient.invalidateQueries({ queryKey: ['tecnicos'] });
        },
    });
};