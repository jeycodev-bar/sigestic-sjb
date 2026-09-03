// api/src/services/dashboard.service.ts
import prisma from '../config/prisma.js';
import { EstadoTicket, Prioridad, EstadoActivo, RolUsuario, EstadoMantenimiento, } from '../generated/prisma/index.js';
// ── Constantes ────────────────────────────────────────────────────────────────
const ESTADOS_ACTIVOS_TICKET = [
    EstadoTicket.PENDIENTE,
    EstadoTicket.ASIGNADO,
    EstadoTicket.EN_PROGRESO,
    EstadoTicket.EN_ESPERA,
];
const ESTADOS_CERRADO = [
    EstadoTicket.CERRADO,
    EstadoTicket.CANCELADO,
];
const MESES_CORTOS = {
    0: 'Ene', 1: 'Feb', 2: 'Mar', 3: 'Abr',
    4: 'May', 5: 'Jun', 6: 'Jul', 7: 'Ago',
    8: 'Sep', 9: 'Oct', 10: 'Nov', 11: 'Dic',
};
// ── Helpers ───────────────────────────────────────────────────────────────────
function inicioDelDia() {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    return hoy;
}
function hace24Horas() {
    return new Date(Date.now() - 24 * 60 * 60 * 1000);
}
function inicioDeHaceMeses(n) {
    const fecha = new Date();
    fecha.setMonth(fecha.getMonth() - n);
    fecha.setDate(1);
    fecha.setHours(0, 0, 0, 0);
    return fecha;
}
function enNDias(n) {
    const fecha = new Date();
    fecha.setDate(fecha.getDate() + n);
    fecha.setHours(23, 59, 59, 999);
    return fecha;
}
function diasRestantes(fecha) {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const diff = fecha.getTime() - hoy.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
}
// ── Servicio ──────────────────────────────────────────────────────────────────
export class DashboardService {
    // ── Entrada unificada — el controlador llama solo aquí ───────────────────
    static async getStats(usuarioId, usuarioRol) {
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
    static async getSolicitante(usuarioId) {
        const where = { solicitante_id: usuarioId };
        const [misTickets, misPendientes, misEnProgreso, misResueltos, misCerrados, porEstadoRaw, satisfaccionRaw,] = await prisma.$transaction([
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
    static async getTecnico(tecnicoId) {
        const [misTicketsActivos, ticketsPendientesPool, ticketsAsignados, ticketsEnProgreso, ticketsEnEspera, ticketsCerradosHoy, tiempoPromedio, totalTicketsSistema, porEstadoRaw,] = await prisma.$transaction([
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
    static async getAdmin() {
        const [totalTickets, ticketsPendientes, ticketsAsignados, ticketsEnProgreso, ticketsEnEspera, ticketsResueltosHoy, ticketsCriticosActivos, ticketsSinAtender24h, porEstadoRaw, porPrioridadRaw, tiempoPromedio, satisfaccionRaw, totalActivos, activosOperativos, activosEnMantenimiento, activosPorEstadoRaw,] = await prisma.$transaction([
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
        const [porCategoriaRaw, rendimientoRaw, tendenciaRaw, equiposRaw, alertas, proximosMantenimientos,] = await Promise.all([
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
    static async getAlertas() {
        const [criticosSinAtender, bloqueados, sinAtender24h, mantenimientosHoy,] = await Promise.all([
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
        const alertas = [];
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
    static async getProximosMantenimientos(tecnicoId) {
        // 1. Tipamos el objeto 'where' usando el tipo nativo de Prisma
        const where = {
            estado: EstadoMantenimiento.PROGRAMADO,
            fecha_programada: {
                gte: new Date(),
                lte: enNDias(7),
            },
        };
        // Si es técnico, solo sus mantenimientos
        if (tecnicoId)
            where.tecnico_id = tecnicoId;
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
    static async getTicketsPorCategoria() {
        const agrupado = await prisma.ticket.groupBy({
            by: ['categoria_id'],
            _count: { _all: true },
            orderBy: { _count: { categoria_id: 'desc' } },
            take: 6,
        });
        if (agrupado.length === 0)
            return [];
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
    static async getRendimientoTecnicos() {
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
        if (agrupado.length === 0)
            return [];
        const ids = agrupado
            .map((r) => r.tecnico_id)
            .filter((id) => id !== null);
        const tecnicos = await prisma.usuario.findMany({
            where: { id: { in: ids } },
            select: { id: true, nombre: true },
        });
        const mapa = new Map(tecnicos.map((t) => [t.id, t.nombre]));
        return agrupado
            .filter((r) => r.tecnico_id !== null)
            .map((r) => ({
            nombre: mapa.get(r.tecnico_id) ?? 'Sin nombre',
            ticketsResueltos: r._count._all,
            tiempoPromedioMin: r._avg.tiempo_atencion_min !== null
                ? Math.round(r._avg.tiempo_atencion_min ?? 0)
                : 0,
        }));
    }
    static async getTendenciaMeses() {
        const desde = inicioDeHaceMeses(5);
        const tickets = await prisma.ticket.findMany({
            where: { fecha_creacion: { gte: desde } },
            select: { fecha_creacion: true },
        });
        const conteo = new Map();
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
            conteo.get(key).cantidad += 1;
        }
        return Array.from(conteo.values()).sort((a, b) => {
            if (a.anio !== b.anio)
                return a.anio - b.anio;
            const orden = Object.values(MESES_CORTOS);
            return orden.indexOf(a.mes) - orden.indexOf(b.mes);
        });
    }
    static async getEquiposConMasIncidencias() {
        const agrupado = await prisma.ticket.groupBy({
            by: ['activo_id'],
            _count: { _all: true },
            where: { activo_id: { not: null } },
            orderBy: { _count: { activo_id: 'desc' } },
            take: 5,
        });
        if (agrupado.length === 0)
            return [];
        const ids = agrupado
            .map((r) => r.activo_id)
            .filter((id) => id !== null);
        const activos = await prisma.activo.findMany({
            where: { id: { in: ids } },
            select: { id: true, codigo_patrimonial: true, marca: true, modelo: true },
        });
        const mapa = new Map(activos.map((a) => [a.id, a]));
        return agrupado
            .filter((r) => r.activo_id !== null)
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
