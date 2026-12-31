import type { GuardarServicioDTO, ServicioAdmin } from '@sigetic/contratos';
import { api } from '../../../config/axios';
import type { ApiResponse } from '../../../types';

const RUTA = '/configuracion/servicios';

function exigirDatos<T>(r: ApiResponse<T>): T {
    if (!r.data) throw new Error(r.error ?? 'No se pudo completar la operación');
    return r.data;
}

export const ServiciosAPI = {
    listar: async () => exigirDatos((await api.get<ApiResponse<ServicioAdmin[]>>(RUTA)).data),
    crear: async (datos: GuardarServicioDTO) =>
        exigirDatos((await api.post<ApiResponse<ServicioAdmin>>(RUTA, datos)).data),
    actualizar: async (id: string, datos: GuardarServicioDTO) =>
        exigirDatos((await api.patch<ApiResponse<ServicioAdmin>>(`${RUTA}/${id}`, datos)).data),
    cambiarEstado: async (id: string, activo: boolean) =>
        exigirDatos((await api.patch<ApiResponse<ServicioAdmin>>(`${RUTA}/${id}/estado`, { activo })).data),
};
