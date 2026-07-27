// // api/src/services/dashboard.service.ts
import prisma from '../config/prisma.js';
import {
    EstadoTicket,
    Prioridad,
    EstadoActivo,
    RolUsuario,
    EstadoMantenimiento,
} from '../generated/prisma/index.js';

import type { Prisma } from '../generated/prisma/index.js';

// ── Tipos de retorno ──────────────────────────────────────────────────────────

export interface TicketsPorEstado {
    estado: EstadoTicket;
    cantidad: number;
}

export interface TicketsPorPrioridad {
    prioridad: Prioridad;
    cantidad: number;
}

export interface TicketsPorCategoria {
    categoria: string;
    cantidad: number;
}

export interface TicketsPorMes {
    mes: string;
    anio: number;
    cantidad: number;
}

export interface TecnicoRendimiento {
    nombre: string;
    ticketsResueltos: number;
    tiempoPromedioMin: number;
}

export interface ActivosPorEstado {
    estado: EstadoActivo;
    cantidad: number;
}

export interface EquipoConMasIncidencias {
    codigoPatrimonial: string;
    descripcion: string;
    totalTickets: number;
}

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

// Vista reducida para el solicitante — solo sus tickets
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

// Vista del técnico — su carga de trabajo
export interface DashboardTecnico {
    rol: 'TECNICO';
    // KPIs personales
    misTicketsActivos: number;
    ticketsPendientesPool: number; // pendientes disponibles para tomar
    ticketsAsignados: number; // asignados a mí sin iniciar
    ticketsEnProgreso: number; // en progreso por mí
    ticketsEnEspera: number; // bloqueados por mí
    ticketsCerradosHoy: number;
    miTiempoPromedio: number | null;
    // Sistema general
    totalTicketsSistema: number;
    alertas: AlertaOperativa[];
    proximosMantenimientos: MantenimientoProximo[];
    porEstado: TicketsPorEstado[];
    tendenciaMeses: TicketsPorMes[];
}

// Vista completa del administrador
export interface DashboardAdmin {
    rol: 'ADMINISTRADOR';
    // KPIs Help Desk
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
    // KPIs Inventario
    totalActivos: number;
    activosOperativos: number;
    activosEnMantenimiento: number;
    // Gráficas
    porEstado: TicketsPorEstado[];
    porPrioridad: TicketsPorPrioridad[];
    porCategoria: TicketsPorCategoria[];
    tendenciaMeses: TicketsPorMes[];
    rendimientoTecnicos: TecnicoRendimiento[];
    activosPorEstado: ActivosPorEstado[];
    equiposConMasIncidencias: EquipoConMasIncidencias[];
    // Alertas y próximos eventos
    alertas: AlertaOperativa[];
    proximosMantenimientos: MantenimientoProximo[];
}

export type DashboardStats =
    | DashboardSolicitante
    | DashboardTecnico
    | DashboardAdmin;

// ── Constantes ────────────────────────────────────────────────────────────────

const ESTADOS_ACTIVOS_TICKET: EstadoTicket[] = [
    EstadoTicket.PENDIENTE,
    EstadoTicket.ASIGNADO,
    EstadoTicket.EN_PROGRESO,
    EstadoTicket.EN_ESPERA,
];

const ESTADOS_CERRADO: EstadoTicket[] = [
    EstadoTicket.CERRADO,
    EstadoTicket.CANCELADO,
];

const MESES_CORTOS: Readonly<Record<number, string>> = {
    0: 'Ene', 1: 'Feb', 2: 'Mar', 3: 'Abr',
    4: 'May', 5: 'Jun', 6: 'Jul', 7: 'Ago',
    8: 'Sep', 9: 'Oct', 10: 'Nov', 11: 'Dic',
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function inicioDelDia(): Date {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    return hoy;
}

function hace24Horas(): Date {
    return new Date(Date.now() - 24 * 60 * 60 * 1000);
}

function inicioDeHaceMeses(n: number): Date {
    const fecha = new Date();
    fecha.setMonth(fecha.getMonth() - n);
    fecha.setDate(1);
    fecha.setHours(0, 0, 0, 0);
    return fecha;
}

function enNDias(n: number): Date {
    const fecha = new Date();
    fecha.setDate(fecha.getDate() + n);
    fecha.setHours(23, 59, 59, 999);
    return fecha;
}

function diasRestantes(fecha: Date): number {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const diff = fecha.getTime() - hoy.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

// ── Servicio ──────────────────────────────────────────────────────────────────

export class DashboardService {

    // ── Entrada unificada — el controlador llama solo aquí ───────────────────
    static async getStats(
        usuarioId: string,
        usuarioRol: RolUsuario
    ): Promise<DashboardStats> {
        switch (usuarioRol) {
            case RolUsuario.SOLICITANTE:
                return DashboardService.getSolicitante(usuarioId);
            case RolUsuario.TECNICO:
                return DashboardService.getTecnico(usuarioId);
            case RolUsuario.ADMINISTRADOR:
                return DashboardService.getAdmin();
        }
    }

    // ── Dashboard del solicitante ─────────────────────────────────────────────
    private static async getSolicitante(
        usuarioId: string
    ): Promise<DashboardSolicitante> {
        const where = { solicitante_id: usuarioId };

        const [
            misTickets,
            misPendientes,
            misEnProgreso,
            misResueltos,
            misCerrados,
            porEstadoRaw,
            satisfaccionRaw,
        ] = await prisma.$transaction([
            prisma.ticket.count({ where }),
            prisma.ticket.count({ where: { ...where, estado: EstadoTicket.PENDIENTE } }),
            prisma.ticket.count({ where: { ...where, estado: EstadoTicket.EN_PROGRESO } }),
            prisma.ticket.count({ where: { ...where, estado: EstadoTicket.RESUELTO } }),
            prisma.ticket.count({ where: { ...where, estado: EstadoTicket.CERRADO } }),
            prisma.ticket.groupBy({
                by: ['estado'],
                _count: { _all: true },
                where,
            }),
            prisma.evaluacion.aggregate({
                _avg: { calificacion: true },
                where: { solicitante_id: usuarioId },
            }),
        ]);

        return {
            rol: 'SOLICITANTE',
            misTickets,
            misPendientes,
            misEnProgreso,
            misResueltos,
            misCerrados,
            satisfaccionDada: satisfaccionRaw._avg.calificacion ?? null,
            porEstado: porEstadoRaw.map((e) => ({
                estado: e.estado,
                cantidad: e._count._all,
            })),
        };
    }

    // ── Dashboard del técnico ─────────────────────────────────────────────────
    private static async getTecnico(
        tecnicoId: string
    ): Promise<DashboardTecnico> {
        const [
            misTicketsActivos,
            ticketsPendientesPool,
            ticketsAsignados,
            ticketsEnProgreso,
            ticketsEnEspera,
            ticketsCerradosHoy,
            tiempoPromedio,
            totalTicketsSistema,
            porEstadoRaw,
        ] = await prisma.$transaction([
            // Mis tickets activos (asignados a mí en cualquier estado activo)
            prisma.ticket.count({
                where: {
                    tecnico_id: tecnicoId,
                    estado: { in: ESTADOS_ACTIVOS_TICKET },
                },
            }),
            // Pool disponible para tomar (pendientes sin técnico)
            prisma.ticket.count({
                where: {
                    estado: EstadoTicket.PENDIENTE,
                    tecnico_id: null,
                },
            }),
            // Asignados a mí sin iniciar
            prisma.ticket.count({
                where: { tecnico_id: tecnicoId, estado: EstadoTicket.ASIGNADO },
            }),
            // En progreso por mí
            prisma.ticket.count({
                where: { tecnico_id: tecnicoId, estado: EstadoTicket.EN_PROGRESO },
            }),
            // Bloqueados por mí
            prisma.ticket.count({
                where: { tecnico_id: tecnicoId, estado: EstadoTicket.EN_ESPERA },
            }),
            // Cerrados hoy por mí
            prisma.ticket.count({
                where: {
                    tecnico_id: tecnicoId,
                    estado: EstadoTicket.CERRADO,
                    fecha_resolucion: { gte: inicioDelDia() },
                },
            }),
            // Mi tiempo promedio de atención
            prisma.ticket.aggregate({
                _avg: { tiempo_atencion_min: true },
                where: {
                    tecnico_id: tecnicoId,
                    estado: { in: ESTADOS_CERRADO },
                    tiempo_atencion_min: { not: null },
                },
            }),
            prisma.ticket.count(),
            prisma.ticket.groupBy({
                by: ['estado'],
                _count: { _all: true },
                orderBy: { _count: { estado: 'desc' } },
            }),
        ]);

        const [alertas, proximosMantenimientos, tendenciaMeses] = await Promise.all([
            DashboardService.getAlertas(),
            DashboardService.getProximosMantenimientos(tecnicoId),
            DashboardService.getTendenciaMeses(),
        ]);

        return {
            rol: 'TECNICO',
            misTicketsActivos,
            ticketsPendientesPool,
            ticketsAsignados,
            ticketsEnProgreso,
            ticketsEnEspera,
            ticketsCerradosHoy,
            miTiempoPromedio: tiempoPromedio._avg.tiempo_atencion_min ?? null,
            totalTicketsSistema,
            alertas,
            proximosMantenimientos,
            porEstado: porEstadoRaw.map((e) => ({
                estado: e.estado,
                cantidad: e._count._all,
            })),
            tendenciaMeses,
        };
    }

    // ── Dashboard del administrador ───────────────────────────────────────────
    private static async getAdmin(): Promise<DashboardAdmin> {
        const [
            totalTickets,
            ticketsPendientes,
            ticketsAsignados,
            ticketsEnProgreso,
            ticketsEnEspera,
            ticketsResueltosHoy,
            ticketsCriticosActivos,
            ticketsSinAtender24h,
            porEstadoRaw,
            porPrioridadRaw,
            tiempoPromedio,
            satisfaccionRaw,
            totalActivos,
            activosOperativos,
            activosEnMantenimiento,
            activosPorEstadoRaw,
        ] = await prisma.$transaction([
            prisma.ticket.count(),

            prisma.ticket.count({
                where: { estado: EstadoTicket.PENDIENTE },
            }),
            prisma.ticket.count({
                where: { estado: EstadoTicket.ASIGNADO },
            }),
            prisma.ticket.count({
                where: { estado: EstadoTicket.EN_PROGRESO },
            }),
            prisma.ticket.count({
                where: { estado: EstadoTicket.EN_ESPERA },
            }),
            prisma.ticket.count({
                where: {
                    estado: EstadoTicket.RESUELTO,
                    fecha_resolucion: { gte: inicioDelDia() },
                },
            }),
            // Tickets críticos en estados activos
            prisma.ticket.count({
                where: {
                    prioridad: Prioridad.CRITICA,
                    estado: { in: ESTADOS_ACTIVOS_TICKET },
                },
            }),
            // Tickets pendientes hace más de 24h sin técnico
            prisma.ticket.count({
                where: {
                    estado: EstadoTicket.PENDIENTE,
                    tecnico_id: null,
                    fecha_creacion: { lte: hace24Horas() },
                },
            }),
            prisma.ticket.groupBy({
                by: ['estado'],
                _count: { _all: true },
                orderBy: { _count: { estado: 'desc' } },
            }),
            prisma.ticket.groupBy({
                by: ['prioridad'],
                _count: { _all: true },
                orderBy: { _count: { prioridad: 'desc' } },
            }),
            prisma.ticket.aggregate({
                _avg: { tiempo_atencion_min: true },
                where: {
                    estado: EstadoTicket.CERRADO,
                    tiempo_atencion_min: { not: null },
                },
            }),
            prisma.evaluacion.aggregate({
                _avg: { calificacion: true },
            }),
            prisma.activo.count(),
            prisma.activo.count({ where: { estado: EstadoActivo.OPERATIVO } }),
            prisma.activo.count({ where: { estado: EstadoActivo.EN_MANTENIMIENTO } }),
            prisma.activo.groupBy({
                by: ['estado'],
                _count: { _all: true },
            }),
        ]);

        const [
            porCategoriaRaw,
            rendimientoRaw,
            tendenciaRaw,
            equiposRaw,
            alertas,
            proximosMantenimientos,
        ] = await Promise.all([
            DashboardService.getTicketsPorCategoria(),
            DashboardService.getRendimientoTecnicos(),
            DashboardService.getTendenciaMeses(),
            DashboardService.getEquiposConMasIncidencias(),
            DashboardService.getAlertas(),
            DashboardService.getProximosMantenimientos(),
        ]);

        return {
            rol: 'ADMINISTRADOR',
            totalTickets,
            ticketsPendientes,
            ticketsAsignados,
            ticketsEnProgreso,
            ticketsEnEspera,
            ticketsResueltosHoy,
            ticketsCriticosActivos,
            ticketsSinAtender24h,
            tiempoPromedioAtencion: tiempoPromedio._avg.tiempo_atencion_min ?? null,
            satisfaccionPromedio: satisfaccionRaw._avg.calificacion !== null
                ? Math.round((satisfaccionRaw._avg.calificacion ?? 0) * 10) / 10
                : null,
            totalActivos,
            activosOperativos,
            activosEnMantenimiento,
            porEstado: porEstadoRaw.map((e) => ({
                estado: e.estado,
                cantidad: e._count._all,
            })),
            porPrioridad: porPrioridadRaw.map((p) => ({
                prioridad: p.prioridad,
                cantidad: p._count._all,
            })),
            porCategoria: porCategoriaRaw,
            tendenciaMeses: tendenciaRaw,
            rendimientoTecnicos: rendimientoRaw,
            activosPorEstado: activosPorEstadoRaw.map((a) => ({
                estado: a.estado,
                cantidad: a._count._all,
            })),
            equiposConMasIncidencias: equiposRaw,
            alertas,
            proximosMantenimientos,
        };
    }

    // ── Alertas operativas ────────────────────────────────────────────────────
    private static async getAlertas(): Promise<AlertaOperativa[]> {
        const [
            criticosSinAtender,
            bloqueados,
            sinAtender24h,
            mantenimientosHoy,
        ] = await Promise.all([
            prisma.ticket.count({
                where: {
                    prioridad: Prioridad.CRITICA,
                    estado: EstadoTicket.PENDIENTE,
                    tecnico_id: null,
                },
            }),
            prisma.ticket.count({
                where: { estado: EstadoTicket.EN_ESPERA },
            }),
            prisma.ticket.count({
                where: {
                    estado: EstadoTicket.PENDIENTE,
                    tecnico_id: null,
                    fecha_creacion: { lte: hace24Horas() },
                },
            }),
            prisma.mantenimiento.count({
                where: {
                    estado: EstadoMantenimiento.PROGRAMADO,
                    fecha_programada: {
                        gte: inicioDelDia(),
                        lte: enNDias(7),
                    },
                },
            }),
        ]);

        const alertas: AlertaOperativa[] = [];

        if (criticosSinAtender > 0) {
            alertas.push({
                tipo: 'critico',
                titulo: 'Tickets críticos sin atender',
                detalle: `${criticosSinAtender} ticket(s) de prioridad CRÍTICA sin técnico asignado`,
                cantidad: criticosSinAtender,
            });
        }

        if (sinAtender24h > 0) {
            alertas.push({
                tipo: 'advertencia',
                titulo: 'Tickets pendientes +24h',
                detalle: `${sinAtender24h} ticket(s) llevan más de 24 horas sin atención`,
                cantidad: sinAtender24h,
            });
        }

        if (bloqueados > 0) {
            alertas.push({
                tipo: 'advertencia',
                titulo: 'Tickets bloqueados',
                detalle: `${bloqueados} ticket(s) en estado EN_ESPERA requieren seguimiento`,
                cantidad: bloqueados,
            });
        }

        if (mantenimientosHoy > 0) {
            alertas.push({
                tipo: 'info',
                titulo: 'Mantenimientos próximos',
                detalle: `${mantenimientosHoy} mantenimiento(s) programado(s) en los próximos 7 días`,
                cantidad: mantenimientosHoy,
            });
        }

        return alertas;
    }

    // ── Próximos mantenimientos ───────────────────────────────────────────────
    // private static async getProximosMantenimientos(
    //     tecnicoId?: string
    // ): Promise<MantenimientoProximo[]> {
    //     const where: Parameters<typeof prisma.mantenimiento.findMany>[0]['where'] = {
    //         estado: EstadoMantenimiento.PROGRAMADO,
    //         fecha_programada: {
    //             gte: new Date(),
    //             lte: enNDias(7),
    //         },
    //     };

    //     // Si es técnico, solo sus mantenimientos
    //     if (tecnicoId) where.tecnico_id = tecnicoId;

    //     const mantenimientos = await prisma.mantenimiento.findMany({
    //         where,
    //         include: {
    //             activo: { select: { codigo_patrimonial: true, marca: true, modelo: true } },
    //             tecnico: { select: { nombre: true } },
    //         },
    //         orderBy: { fecha_programada: 'asc' },
    //         take: 5,
    //     });

    //     return mantenimientos.map((m) => ({
    //         id: m.id,
    //         descripcion: m.descripcion,
    //         equipo: `${m.activo.marca} ${m.activo.modelo} [${m.activo.codigo_patrimonial}]`,
    //         tecnico: m.tecnico.nombre,
    //         fechaProgramada: m.fecha_programada.toISOString(),
    //         diasRestantes: diasRestantes(m.fecha_programada),
    //     }));
    // }
    private static async getProximosMantenimientos(
        tecnicoId?: string
    ): Promise<MantenimientoProximo[]> {

        // 1. Tipamos el objeto 'where' usando el tipo nativo de Prisma
        const where: Prisma.MantenimientoWhereInput = {
            estado: EstadoMantenimiento.PROGRAMADO,
            fecha_programada: {
                gte: new Date(),
                lte: enNDias(7),
            },
        };

        // Si es técnico, solo sus mantenimientos
        if (tecnicoId) where.tecnico_id = tecnicoId;

        const mantenimientos = await prisma.mantenimiento.findMany({
            where,
            include: {
                activo: { select: { codigo_patrimonial: true, marca: true, modelo: true } },
                tecnico: { select: { nombre: true } },
            },
            orderBy: { fecha_programada: 'asc' },
            take: 5,
        });

        return mantenimientos.map((m) => ({
            id: m.id,
            descripcion: m.descripcion,
            equipo: `${m.activo.marca} ${m.activo.modelo} [${m.activo.codigo_patrimonial}]`,
            tecnico: m.tecnico.nombre,
            fechaProgramada: m.fecha_programada.toISOString(),
            diasRestantes: diasRestantes(m.fecha_programada),
        }));
    }

    // ── Auxiliares compartidos ────────────────────────────────────────────────

    private static async getTicketsPorCategoria(): Promise<TicketsPorCategoria[]> {
        const agrupado = await prisma.ticket.groupBy({
            by: ['categoria_id'],
            _count: { _all: true },
            orderBy: { _count: { categoria_id: 'desc' } },
            take: 6,
        });
        if (agrupado.length === 0) return [];

        const ids = agrupado.map((r) => r.categoria_id);
        const categorias = await prisma.categoriaProblema.findMany({
            where: { id: { in: ids } },
            select: { id: true, nombre: true },
        });
        const mapa = new Map(categorias.map((c) => [c.id, c.nombre]));

        return agrupado.map((r) => ({
            categoria: mapa.get(r.categoria_id) ?? 'Sin categoría',
            cantidad: r._count._all,
        }));
    }

    private static async getRendimientoTecnicos(): Promise<TecnicoRendimiento[]> {
        const agrupado = await prisma.ticket.groupBy({
            by: ['tecnico_id'],
            _count: { _all: true },
            _avg: { tiempo_atencion_min: true },
            where: {
                estado: { in: ESTADOS_CERRADO },
                tecnico_id: { not: null },
            },
            orderBy: { _count: { tecnico_id: 'desc' } },
            take: 5,
        });
        if (agrupado.length === 0) return [];

        const ids = agrupado
            .map((r) => r.tecnico_id)
            .filter((id): id is string => id !== null);

        const tecnicos = await prisma.usuario.findMany({
            where: { id: { in: ids } },
            select: { id: true, nombre: true },
        });
        const mapa = new Map(tecnicos.map((t) => [t.id, t.nombre]));

        return agrupado
            .filter((r): r is typeof r & { tecnico_id: string } => r.tecnico_id !== null)
            .map((r) => ({
                nombre: mapa.get(r.tecnico_id) ?? 'Sin nombre',
                ticketsResueltos: r._count._all,
                tiempoPromedioMin: r._avg.tiempo_atencion_min !== null
                    ? Math.round(r._avg.tiempo_atencion_min ?? 0)
                    : 0,
            }));
    }

    private static async getTendenciaMeses(): Promise<TicketsPorMes[]> {
        const desde = inicioDeHaceMeses(5);
        const tickets = await prisma.ticket.findMany({
            where: { fecha_creacion: { gte: desde } },
            select: { fecha_creacion: true },
        });

        const conteo = new Map<string, TicketsPorMes>();
        for (const ticket of tickets) {
            const fecha = new Date(ticket.fecha_creacion);
            const mes = fecha.getMonth();
            const anio = fecha.getFullYear();
            const key = `${anio}-${mes}`;

            if (!conteo.has(key)) {
                conteo.set(key, {
                    mes: MESES_CORTOS[mes] ?? String(mes + 1),
                    anio,
                    cantidad: 0,
                });
            }
            conteo.get(key)!.cantidad += 1;
        }

        return Array.from(conteo.values()).sort((a, b) => {
            if (a.anio !== b.anio) return a.anio - b.anio;
            const orden = Object.values(MESES_CORTOS);
            return orden.indexOf(a.mes) - orden.indexOf(b.mes);
        });
    }

    private static async getEquiposConMasIncidencias(): Promise<EquipoConMasIncidencias[]> {
        const agrupado = await prisma.ticket.groupBy({
            by: ['activo_id'],
            _count: { _all: true },
            where: { activo_id: { not: null } },
            orderBy: { _count: { activo_id: 'desc' } },
            take: 5,
        });
        if (agrupado.length === 0) return [];

        const ids = agrupado
            .map((r) => r.activo_id)
            .filter((id): id is string => id !== null);

        const activos = await prisma.activo.findMany({
            where: { id: { in: ids } },
            select: { id: true, codigo_patrimonial: true, marca: true, modelo: true },
        });
        const mapa = new Map(activos.map((a) => [a.id, a]));

        return agrupado
            .filter((r): r is typeof r & { activo_id: string } => r.activo_id !== null)
            .map((r) => {
                const activo = mapa.get(r.activo_id);
                return {
                    codigoPatrimonial: activo?.codigo_patrimonial ?? '—',
                    descripcion: activo
                        ? `${activo.marca} ${activo.modelo}`
                        : 'Equipo desconocido',
                    totalTickets: r._count._all,
                };
            });
    }
}