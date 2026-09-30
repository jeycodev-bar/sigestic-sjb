// web/src/features/inventario/hooks/useActivoImagen.ts
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../../../config/axios';
import { INVENTARIO_KEY } from './useInventario';

export const useActivoImagen = (activoId: string) => {
    const queryClient = useQueryClient();

    const invalidarCache = () => {
        // Mantiene la UI sincronizada invalidando tanto el detalle como la lista
        void queryClient.invalidateQueries({ queryKey: [INVENTARIO_KEY, 'detalle', activoId] });
        void queryClient.invalidateQueries({ queryKey: [INVENTARIO_KEY] });
    };

    const subir = useMutation({
        mutationFn: async (file: File) => {
            const form = new FormData();
            form.append('imagen', file);
            return api.post(
                `/activos/${activoId}/imagen`,
                form,
                { headers: { 'Content-Type': 'multipart/form-data' } }
            );
        },
        onSuccess: invalidarCache,
    });

    const eliminar = useMutation({
        mutationFn: async () => {
            return api.delete(`/activos/${activoId}/imagen`);
        },
        onSuccess: invalidarCache,
    });

    return {
        subir,
        eliminar,
        isPending: subir.isPending || eliminar.isPending,
    };
};