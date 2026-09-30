// web/src/features/dashboard/api/dashboard.api.ts
import { api } from '../../../config/axios';
import type { ApiResponse } from '../../../types';
import type { EstadoTicket, Prioridad } from '../../tickets/api/tickets.api';
import type { EstadoActivo } from '../../inventario/api/inventario.api';

export interface AlertaOperativa {
    tipo: 'critico' | 'advertencia' | 'info';
    titulo: string;
    detalle: string;
    cantidad: number;
}

export interface MantenimientoProximo {
    id: string;
    descripcion: string;
    equipo: string;
    tecnico: string;
    fechaProgramada: string;
    diasRestantes: number;
}

export interface TicketsPorEstado { estado: EstadoTicket; cantidad: number }
export interface TicketsPorPrioridad { prioridad: Prioridad; cantidad: number }
export interface TicketsPorCategoria { categoria: string; cantidad: number }
export interface TicketsPorMes { mes: string; anio: number; cantidad: number }
export interface TecnicoRendimiento {
    nombre: string;
    ticketsResueltos: number;
    tiempoPromedioMin: number;
}
export interface ActivosPorEstado { estado: EstadoActivo; cantidad: number }
export interface EquipoConMasIncidencias {
    codigoPatrimonial: string;
    descripcion: string;
    totalTickets: number;
}
//---------------------------------------------------------
export interface DashboardSolicitante {
    rol: 'SOLICITANTE';
    misTickets: number;
    misPendientes: number;
    misEnProgreso: number;
    misResueltos: number;
    misCerrados: number;
    satisfaccionDada: number | null;
    porEstado: TicketsPorEstado[];
}

export interface DashboardTecnico {
    rol: 'TECNICO';
    misTicketsActivos: number;
    ticketsPendientesPool: number;
    ticketsAsignados: number;
    ticketsEnProgreso: number;
    ticketsEnEspera: number;
    ticketsCerradosHoy: number;
    miTiempoPromedio: number | null;
    totalTicketsSistema: number;
    alertas: AlertaOperativa[];
    proximosMantenimientos: MantenimientoProximo[];
    porEstado: TicketsPorEstado[];
    tendenciaMeses: TicketsPorMes[];
}

export interface DashboardAdmin {
    rol: 'ADMINISTRADOR';
    totalTickets: number;
    ticketsPendientes: number;
    ticketsAsignados: number;
    ticketsEnProgreso: number;
    ticketsEnEspera: number;
    ticketsResueltosHoy: number;
    ticketsCriticosActivos: number;
    ticketsSinAtender24h: number;
    tiempoPromedioAtencion: number | null;
    satisfaccionPromedio: number | null;
    totalActivos: number;
    activosOperativos: number;
    activosEnMantenimiento: number;
    porEstado: TicketsPorEstado[];
    porPrioridad: TicketsPorPrioridad[];
    porCategoria: TicketsPorCategoria[];
    tendenciaMeses: TicketsPorMes[];
    rendimientoTecnicos: TecnicoRendimiento[];
    activosPorEstado: ActivosPorEstado[];
    equiposConMasIncidencias: EquipoConMasIncidencias[];
    alertas: AlertaOperativa[];
    proximosMantenimientos: MantenimientoProximo[];
}

export type DashboardStats = DashboardSolicitante | DashboardTecnico | DashboardAdmin;

export const DashboardAPI = {
    getStats: async (): Promise<DashboardStats> => {
        const response = await api.get<ApiResponse<DashboardStats>>('/dashboard/stats');
        if (!response.data.data) throw new Error(response.data.error ?? 'No se recibieron estadísticas del servidor');
        return response.data.data;
    },
};