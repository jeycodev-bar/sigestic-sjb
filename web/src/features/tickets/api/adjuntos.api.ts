import type { AdjuntoTicket } from '@sigetic/contratos';
import { api } from '../../../config/axios';
import type { ApiResponse } from '../../../types';

export const AdjuntosAPI = {
    subir: async (ticketId: string, archivo: File, esPublico: boolean) => {
        const form = new FormData();
        form.append('es_publico', String(esPublico));
        form.append('archivo', archivo);
        const { data } = await api.post<ApiResponse<AdjuntoTicket>>(`/tickets/${ticketId}/adjuntos`, form, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
        return data.data;
    },

    // Con el token de la sesión: un enlace normal no lo enviaría
    descargar: async (ticketId: string, adjunto: AdjuntoTicket) => {
        const { data } = await api.get<Blob>(`/tickets/${ticketId}/adjuntos/${adjunto.id}`, { responseType: 'blob' });
        const url = URL.createObjectURL(data);
        const enlace = document.createElement('a');
        enlace.href = url;
        enlace.download = adjunto.nombre_archivo;
        document.body.appendChild(enlace);
        enlace.click();
        enlace.remove();
        URL.revokeObjectURL(url);
    },

    retirar: async (ticketId: string, adjuntoId: string) => {
        await api.delete(`/tickets/${ticketId}/adjuntos/${adjuntoId}`);
    },
};
