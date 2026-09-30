// api/src/modules/reporte/reporte.service.ts
import prisma from '#shared/config/prisma.js';
import type {
    EstadoTicket,
    Prioridad,
    EstadoActivo,
    TipoMantenimiento,
    EstadoMantenimiento,
} from '#generated/prisma/index.js';
import { AppError } from '#shared/errors/index.js';
import { MAX_REGISTROS } from './reporte.schema.js';
import type {
    FiltrosReporteTickets,
    FiltrosReporteInventario,
    FiltrosReporteMantenimientos,
    FiltrosReporteTecnicos,
} from './reporte.schema.js';
import type { Prisma } from '#generated/prisma/index.js';

// ── Tipos de retorno — desacoplados de Prisma ─────────────────────────────────

export interface FilaReporteTicket {
    numero_ticket: string;
    titulo: string;
    estado: EstadoTicket;
    prioridad: Prioridad;
    categoria: string;
    area: string;
    solicitante: string;
    tecnico: string;
    fecha_creacion: string;
    fecha_resolucion: string;
    tiempo_atencion_min: number | null;
    solucion_aplicada: string;
    calificacion: number | null;
}

export interface FilaReporteActivo {
    codigo_patrimonial: string;
    nombre: string;
    marca: string;
    modelo: string;
    numero_serie: string;
    categoria: string;
    area: string;
    estado: EstadoActivo;
    responsable: string;
    fecha_adquisicion: string;
    valor_compra: string;
    total_tickets: number;
    total_mantenimientos: number;
    observaciones: string;
}

export interface FilaReporteMantenimiento {
    tipo: TipoMantenimiento;
    estado: EstadoMantenimiento;
    equipo: string;
    codigo_patrimonial: string;
    area: string;
    tecnico: string;
    descripcion: string;
    fecha_programada: string;
    fecha_realizada: string;
    observaciones: string;
}

export interface FilaReporteTecnico {
    nombre: string;
    email: string;
    tickets_asignados: number;
    tickets_resueltos: number;
    tickets_cancelados: number;
    tiempo_promedio_min: number | null;
    satisfaccion_promedio: number | null;
}

export interface MetadatosReporte {
    titulo: string;
    generado_en: string;
    generado_por: string;
    filtros_aplicados: string;
    total_registros: number;
}

export interface ResultadoReporte<T> {
    metadatos: MetadatosReporte;
    datos: T[];
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatearFecha(fecha: Date | null | undefined): string {
    if (!fecha) return '—';
    return fecha.toLocaleDateString('es-PE', {
        day: '2-digit', month: '2-digit', year: 'numeric',
    });
}

// no-redundant-type-constituents es un falso positivo del type-checking
// service de typescript-eslint sobre el patrón `import X = require(...)`
// que usa el cliente generado de Prisma para reexportar Decimal.js
// (`export import Decimal = runtime.Decimal`). `pnpm typecheck` (tsc real)
// compila este mismo código sin errores — no es un bug real. Se documenta
// y se deja pasar acá en vez de tipar distinto el parámetro, que solo
// mueve el "error type" al call site (a.valor_compra) sin resolver nada.
function formatearDecimal(valor: Prisma.Decimal | null | undefined): string {
    if (!valor) return '—';
    return `S/. ${Number(valor).toFixed(2)}`;
}

// Verifica el volumen antes de ejecutar la consulta costosa.
// Protege contra consultas que retornen millones de filas.
function verificarVolumen(count: number, contexto: string): void {
    if (count > MAX_REGISTROS) {
        // Se usa AppError directo, no una subclase de dominio: este límite
        // es una protección técnica de rendimiento del propio reporte, no
        // una regla de negocio del dominio de tickets/activos/mantenimientos.
        // 422 sigue siendo semánticamente correcto (el request es válido en
        // forma, pero su combinación de filtros produce un resultado
        // inviable de procesar).
        throw new AppError(
            `La consulta retornaría ${count.toLocaleString()} registros, superando el límite de ${MAX_REGISTROS.toLocaleString()}. ` +
            `Reduce el rango de fechas o aplica más filtros para ${contexto}.`,
            422
        );
    }
}

// ── Servicio ──────────────────────────────────────────────────────────────────

export class ReporteService {

    // ── REPORTE DE TICKETS ────────────────────────────────────────────────────
    static async getReporteTickets(
        filtros: FiltrosReporteTickets,
        nombreUsuario: string
    ): Promise<ResultadoReporte<FilaReporteTicket>> {
        const where: Prisma.TicketWhereInput = {
            fecha_creacion: {
                gte: new Date(filtros.fecha_desde),
                lte: new Date(filtros.fecha_hasta),
            },
        };

        if (filtros.area_id) where.area_id = filtros.area_id;
        if (filtros.tecnico_id) where.tecnico_id = filtros.tecnico_id;
        if (filtros.categoria_id) where.categoria_id = filtros.categoria_id;
        if (filtros.estado) where.estado = filtros.estado;
        if (filtros.prioridad) where.prioridad = filtros.prioridad;

        // Verificación de volumen — COUNT es barato, el SELECT completo no
        const total = await prisma.ticket.count({ where });
        verificarVolumen(total, 'tickets');

        const tickets = await prisma.ticket.findMany({
            where,
            include: {
                solicitante: { select: { nombre: true } },
                tecnico: { select: { nombre: true } },
                categoria: { select: { nombre: true } },
                area: { select: { nombre: true } },
                evaluacion: { select: { calificacion: true } },
            },
            orderBy: { fecha_creacion: 'asc' },
        });

        const datos: FilaReporteTicket[] = tickets.map((t) => ({
            numero_ticket: t.numero_ticket,
            titulo: t.titulo,
            estado: t.estado,
            prioridad: t.prioridad,
            categoria: t.categoria.nombre,
            area: t.area.nombre,
            solicitante: t.solicitante.nombre,
            tecnico: t.tecnico?.nombre ?? 'Sin asignar',
            fecha_creacion: formatearFecha(t.fecha_creacion),
            fecha_resolucion: formatearFecha(t.fecha_resolucion),
            tiempo_atencion_min: t.tiempo_atencion_min,
            solucion_aplicada: t.solucion_aplicada ?? '—',
            calificacion: t.evaluacion?.calificacion ?? null,
        }));

        // Descripción legible de los filtros aplicados para el encabezado del reporte
        const filtrosTexto = [
            `Período: ${formatearFecha(new Date(filtros.fecha_desde))} al ${formatearFecha(new Date(filtros.fecha_hasta))}`,
            filtros.estado ? `Estado: ${filtros.estado}` : null,
            filtros.prioridad ? `Prioridad: ${filtros.prioridad}` : null,
        ].filter(Boolean).join(' | ');

        return {
            metadatos: {
                titulo: 'Reporte de Tickets de Soporte Técnico',
                generado_en: new Date().toLocaleString('es-PE'),
                generado_por: nombreUsuario,
                filtros_aplicados: filtrosTexto,
                total_registros: total,
            },
            datos,
        };
    }

    // ── REPORTE DE INVENTARIO ─────────────────────────────────────────────────
    static async getReporteInventario(
        filtros: FiltrosReporteInventario,
        nombreUsuario: string
    ): Promise<ResultadoReporte<FilaReporteActivo>> {
        const where: Prisma.ActivoWhereInput = {};

        if (filtros.area_id) where.area_id = filtros.area_id;
        if (filtros.categoria_id) where.categoria_id = filtros.categoria_id;
        if (filtros.estado) where.estado = filtros.estado;

        const total = await prisma.activo.count({ where });
        verificarVolumen(total, 'activos');

        const activos = await prisma.activo.findMany({
            where,
            include: {
                categoria: { select: { nombre: true } },
                area: { select: { nombre: true } },
                usuario_asignado: { select: { nombre: true } },
                _count: {
                    select: { tickets: true, mantenimientos: true },
                },
            },
            orderBy: [
                { area_id: 'asc' },
                { codigo_patrimonial: 'asc' },
            ],
        });

        const datos: FilaReporteActivo[] = activos.map((a) => ({
            codigo_patrimonial: a.codigo_patrimonial,
            nombre: a.nombre ?? '—',
            marca: a.marca,
            modelo: a.modelo,
            numero_serie: a.numero_serie ?? '—',
            categoria: a.categoria.nombre,
            area: a.area.nombre,
            estado: a.estado,
            responsable: a.usuario_asignado?.nombre ?? 'Sin asignar',
            fecha_adquisicion: formatearFecha(a.fecha_adquisicion),
            valor_compra: formatearDecimal(a.valor_compra),
            total_tickets: a._count.tickets,
            total_mantenimientos: a._count.mantenimientos,
            observaciones: a.observaciones ?? '—',
        }));

        const filtrosTexto = [
            filtros.estado ? `Estado: ${filtros.estado}` : 'Todos los estados',
        ].join(' | ');

        return {
            metadatos: {
                titulo: 'Inventario de Activos TIC — Municipalidad Distrital de San Juan Bautista',
                generado_en: new Date().toLocaleString('es-PE'),
                generado_por: nombreUsuario,
                filtros_aplicados: filtrosTexto,
                total_registros: total,
            },
            datos,
        };
    }

    // ── REPORTE DE MANTENIMIENTOS ─────────────────────────────────────────────
    static async getReporteMantenimientos(
        filtros: FiltrosReporteMantenimientos,
        nombreUsuario: string
    ): Promise<ResultadoReporte<FilaReporteMantenimiento>> {
        const where: Prisma.MantenimientoWhereInput = {
            fecha_programada: {
                gte: new Date(filtros.fecha_desde),
                lte: new Date(filtros.fecha_hasta),
            },
        };

        if (filtros.tecnico_id) where.tecnico_id = filtros.tecnico_id;
        if (filtros.activo_id) where.activo_id = filtros.activo_id;
        if (filtros.tipo) where.tipo = filtros.tipo;
        if (filtros.estado) where.estado = filtros.estado;

        const total = await prisma.mantenimiento.count({ where });
        verificarVolumen(total, 'mantenimientos');

        const mantenimientos = await prisma.mantenimiento.findMany({
            where,
            include: {
                activo: {
                    select: {
                        codigo_patrimonial: true,
                        marca: true,
                        modelo: true,
                        area: { select: { nombre: true } },
                    },
                },
                tecnico: { select: { nombre: true } },
            },
            orderBy: { fecha_programada: 'asc' },
        });

        const datos: FilaReporteMantenimiento[] = mantenimientos.map((m) => ({
            tipo: m.tipo,
            estado: m.estado,
            equipo: `${m.activo.marca} ${m.activo.modelo}`,
            codigo_patrimonial: m.activo.codigo_patrimonial,
            area: m.activo.area.nombre,
            tecnico: m.tecnico.nombre,
            descripcion: m.descripcion,
            fecha_programada: formatearFecha(m.fecha_programada),
            fecha_realizada: formatearFecha(m.fecha_realizada),
            observaciones: m.observaciones ?? '—',
        }));

        return {
            metadatos: {
                titulo: 'Reporte de Mantenimientos TIC',
                generado_en: new Date().toLocaleString('es-PE'),
                generado_por: nombreUsuario,
                filtros_aplicados: `Período: ${formatearFecha(new Date(filtros.fecha_desde))} al ${formatearFecha(new Date(filtros.fecha_hasta))}`,
                total_registros: total,
            },
            datos,
        };
    }

    // ── REPORTE DE RENDIMIENTO DE TÉCNICOS ────────────────────────────────────
    static async getReporteTecnicos(
        filtros: FiltrosReporteTecnicos,
        nombreUsuario: string
    ): Promise<ResultadoReporte<FilaReporteTecnico>> {
        const rango = {
            gte: new Date(filtros.fecha_desde),
            lte: new Date(filtros.fecha_hasta),
        };

        // Traemos todos los técnicos activos (o el técnico filtrado)
        const whereTecnico: Prisma.UsuarioWhereInput = {
            rol: 'TECNICO',
            activo: true,
        };
        if (filtros.tecnico_id) whereTecnico.id = filtros.tecnico_id;

        const tecnicos = await prisma.usuario.findMany({
            where: whereTecnico,
            select: { id: true, nombre: true, email: true },
            orderBy: { nombre: 'asc' },
        });

        // Para cada técnico calculamos sus métricas en el período.
        // Usamos Promise.all para paralelismo — N técnicos = N consultas paralelas.
        const datos: FilaReporteTecnico[] = await Promise.all(
            tecnicos.map(async (t) => {
                const whereTickets: Prisma.TicketWhereInput = {
                    tecnico_id: t.id,
                    fecha_creacion: rango,
                };

                const [
                    asignados,
                    resueltos,
                    cancelados,
                    tiempoPromedio,
                    satisfaccion,
                ] = await Promise.all([
                    prisma.ticket.count({ where: whereTickets }),
                    prisma.ticket.count({
                        where: { ...whereTickets, estado: 'CERRADO' },
                    }),
                    prisma.ticket.count({
                        where: { ...whereTickets, estado: 'CANCELADO' },
                    }),
                    prisma.ticket.aggregate({
                        _avg: { tiempo_atencion_min: true },
                        where: {
                            ...whereTickets,
                            estado: 'CERRADO',
                            tiempo_atencion_min: { not: null },
                        },
                    }),
                    prisma.evaluacion.aggregate({
                        _avg: { calificacion: true },
                        where: {
                            ticket: { tecnico_id: t.id, fecha_creacion: rango },
                        },
                    }),
                ]);

                return {
                    nombre: t.nombre,
                    email: t.email,
                    tickets_asignados: asignados,
                    tickets_resueltos: resueltos,
                    tickets_cancelados: cancelados,
                    tiempo_promedio_min: tiempoPromedio._avg.tiempo_atencion_min
                        ? Math.round(tiempoPromedio._avg.tiempo_atencion_min)
                        : null,
                    satisfaccion_promedio: satisfaccion._avg.calificacion
                        ? Math.round((satisfaccion._avg.calificacion) * 10) / 10
                        : null,
                };
            })
        );

        return {
            metadatos: {
                titulo: 'Reporte de Rendimiento de Técnicos TIC',
                generado_en: new Date().toLocaleString('es-PE'),
                generado_por: nombreUsuario,
                filtros_aplicados: `Período: ${formatearFecha(new Date(filtros.fecha_desde))} al ${formatearFecha(new Date(filtros.fecha_hasta))}`,
                total_registros: datos.length,
            },
            datos,
        };
    }
}