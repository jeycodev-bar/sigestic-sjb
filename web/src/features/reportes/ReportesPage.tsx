// web/src/features/reportes/ReportesPage.tsx
import { useState } from 'react';
import {
    FileText, Download,
    Ticket, Monitor, Wrench, Users,
    FileSpreadsheet, FileDown, Eye, Filter,
} from 'lucide-react';
import { toast } from 'sonner';
import { useQuery } from '@tanstack/react-query';
import { ReportesAPI } from './api/reportes.api';
import { exportarPDF, exportarExcel } from './lib/exportadores';
import { useAreas, useTecnicos } from '../catalogos/hooks/useCatalogos';
import type {
    FiltrosReporteTickets,
    FiltrosReporteInventario,
    FiltrosReporteMantenimientos,
    FiltrosReporteTecnicos,
    ResultadoReporte,
    FilaPlana,
} from './types/reporte.types';

import { aFechaLocalISO, obtenerFechaHoyLocal, obtenerPrimerDiaMesLocal } from '../../utils/formato.util';
import { PageHeader, Button, ErrorState, EmptyState, SelectableStatCard } from '../../components/ui';

type TipoReporte = 'tickets' | 'inventario' | 'mantenimientos' | 'tecnicos';

const TIPOS_REPORTE: Record<TipoReporte, {
    label: string;
    descripcion: string;
    icon: React.ElementType;
    tieneFechas: boolean;
}> = {
    tickets: { label: 'Tickets de soporte', descripcion: 'Todas las incidencias con estado, tiempos y evaluaciones', icon: Ticket, tieneFechas: true },
    inventario: { label: 'Inventario TIC', descripcion: 'Estado actual del parque tecnológico y valor patrimonial', icon: Monitor, tieneFechas: false },
    mantenimientos: { label: 'Mantenimientos', descripcion: 'Intervenciones técnicas preventivas y correctivas', icon: Wrench, tieneFechas: true },
    tecnicos: { label: 'Rendimiento', descripcion: 'Métricas de productividad y satisfacción por técnico', icon: Users, tieneFechas: true },
};

const ORDEN_TIPOS_REPORTE: TipoReporte[] = ['tickets', 'inventario', 'mantenimientos', 'tecnicos'];

const COLUMNAS: Record<TipoReporte, { header: string; dataKey: string }[]> = {
    tickets: [
        { header: 'N° Ticket', dataKey: 'numero_ticket' },
        { header: 'Título', dataKey: 'titulo' },
        { header: 'Estado', dataKey: 'estado' },
        { header: 'Prioridad', dataKey: 'prioridad' },
        { header: 'Categoría', dataKey: 'categoria' },
        { header: 'Área', dataKey: 'area' },
        { header: 'Solicitante', dataKey: 'solicitante' },
        { header: 'Técnico', dataKey: 'tecnico' },
        { header: 'F. Creación', dataKey: 'fecha_creacion' },
        { header: 'F. Resolución', dataKey: 'fecha_resolucion' },
        { header: 'T. Atención', dataKey: 'tiempo_atencion_min' },
        { header: 'Calificación', dataKey: 'calificacion' },
        { header: 'Solución', dataKey: 'solucion_aplicada' },
    ],
    inventario: [
        { header: 'Código Patr.', dataKey: 'codigo_patrimonial' },
        { header: 'Nombre', dataKey: 'nombre' },
        { header: 'Marca', dataKey: 'marca' },
        { header: 'Modelo', dataKey: 'modelo' },
        { header: 'N° Serie', dataKey: 'numero_serie' },
        { header: 'Categoría', dataKey: 'categoria' },
        { header: 'Área', dataKey: 'area' },
        { header: 'Estado', dataKey: 'estado' },
        { header: 'Responsable', dataKey: 'responsable' },
        { header: 'F. Adquisición', dataKey: 'fecha_adquisicion' },
        { header: 'Valor Compra', dataKey: 'valor_compra' },
        { header: 'N° Tickets', dataKey: 'total_tickets' },
        { header: 'N° Mantenim.', dataKey: 'total_mantenimientos' },
    ],
    mantenimientos: [
        { header: 'Tipo', dataKey: 'tipo' },
        { header: 'Estado', dataKey: 'estado' },
        { header: 'Equipo', dataKey: 'equipo' },
        { header: 'Código Patr.', dataKey: 'codigo_patrimonial' },
        { header: 'Área', dataKey: 'area' },
        { header: 'Técnico', dataKey: 'tecnico' },
        { header: 'Descripción', dataKey: 'descripcion' },
        { header: 'F. Programada', dataKey: 'fecha_programada' },
        { header: 'F. Realizada', dataKey: 'fecha_realizada' },
        { header: 'Observaciones', dataKey: 'observaciones' },
    ],
    tecnicos: [
        { header: 'Técnico', dataKey: 'nombre' },
        { header: 'Email', dataKey: 'email' },
        { header: 'Asignados', dataKey: 'tickets_asignados' },
        { header: 'Resueltos', dataKey: 'tickets_resueltos' },
        { header: 'Cancelados', dataKey: 'tickets_cancelados' },
        { header: 'T. Prom. (min)', dataKey: 'tiempo_promedio_min' },
        { header: 'Satisfacción', dataKey: 'satisfaccion_promedio' },
    ],
};

// ── Helpers de fecha — siempre en hora LOCAL, nunca UTC directo ──────────────
function nombreArchivo(tipo: TipoReporte, desde?: string, hasta?: string): string {
    const sufijo = desde && hasta ? `_${desde}_al_${hasta}` : `_${obtenerFechaHoyLocal()}`;
    return `SIGETIC_${tipo.toUpperCase()}${sufijo}`;
}

// ── Clases CSS base ────────────────────────────────────────────────────────
const inputStyles = "block w-full rounded-lg border border-ui-border bg-surface-muted/50 px-3.5 py-2.5 text-sm text-text-main transition-all focus:border-brand-primary focus:bg-surface-main focus:ring-4 focus:ring-brand-primary/10 hover:border-ui-border hover:bg-surface-muted outline-none";
const labelStyles = "block text-xs font-semibold text-text-muted mb-1.5 uppercase tracking-wide";

export const ReportesPage = () => {
    const [tipoSeleccionado, setTipoSeleccionado] = useState<TipoReporte>('tickets');
    const [fechaDesde, setFechaDesde] = useState(obtenerPrimerDiaMesLocal());
    const [fechaHasta, setFechaHasta] = useState(obtenerFechaHoyLocal());

    const [areaId, setAreaId] = useState('');
    const [tecnicoId, setTecnicoId] = useState('');
    const [estadoFiltro, setEstadoFiltro] = useState('');
    const [prioridad, setPrioridad] = useState('');

    const [consultarAhora, setConsultarAhora] = useState(false);

    const { data: areas = [] } = useAreas();
    const { data: tecnicos = [] } = useTecnicos();

    const tipo = TIPOS_REPORTE[tipoSeleccionado];

    const filtrosTickets: FiltrosReporteTickets = {
        fecha_desde: aFechaLocalISO(fechaDesde),
        fecha_hasta: aFechaLocalISO(fechaHasta, true),
        ...(areaId && { area_id: areaId }),
        ...(tecnicoId && { tecnico_id: tecnicoId }),
        ...(estadoFiltro && { estado: estadoFiltro as FiltrosReporteTickets['estado'] }),
        ...(prioridad && { prioridad: prioridad as FiltrosReporteTickets['prioridad'] }),
    };

    const filtrosInventario: FiltrosReporteInventario = {
        ...(areaId && { area_id: areaId }),
        ...(estadoFiltro && { estado: estadoFiltro as FiltrosReporteInventario['estado'] }),
    };

    const filtrosMantenimientos: FiltrosReporteMantenimientos = {
        fecha_desde: aFechaLocalISO(fechaDesde),
        fecha_hasta: aFechaLocalISO(fechaHasta, true),
        ...(tecnicoId && { tecnico_id: tecnicoId }),
        ...(estadoFiltro && { estado: estadoFiltro as FiltrosReporteMantenimientos['estado'] }),
    };

    const filtrosTecnicos: FiltrosReporteTecnicos = {
        fecha_desde: aFechaLocalISO(fechaDesde),
        fecha_hasta: aFechaLocalISO(fechaHasta, true),
        ...(tecnicoId && { tecnico_id: tecnicoId }),
    };

    const { data, isLoading, isError, error, refetch } = useQuery<ResultadoReporte>({
        queryKey: ['reporte', tipoSeleccionado, fechaDesde, fechaHasta, areaId, tecnicoId, estadoFiltro, prioridad],
        queryFn: async (): Promise<ResultadoReporte> => {
            switch (tipoSeleccionado) {
                case 'tickets': return ReportesAPI.getTickets(filtrosTickets);
                case 'inventario': return ReportesAPI.getInventario(filtrosInventario);
                case 'mantenimientos': return ReportesAPI.getMantenimientos(filtrosMantenimientos);
                case 'tecnicos': return ReportesAPI.getTecnicos(filtrosTecnicos);
            }
        },
        enabled: consultarAhora,
        staleTime: Infinity,
        retry: false,
    });

    // const handleGenerar = () => {
    //     setConsultarAhora(true);
    //     if (consultarAhora) refetch();
    // };
    const handleGenerar = () => {
        setConsultarAhora(true);
        if (consultarAhora) void refetch();
    };

    const handleCambioTipo = (tipoId: TipoReporte) => {
        setTipoSeleccionado(tipoId);
        setConsultarAhora(false);
        setEstadoFiltro('');
        setPrioridad('');
    };

    const handleExportar = (formato: 'pdf' | 'excel') => {
        if (!data) return;

        const config = {
            metadatos: data.metadatos,
            columnas: COLUMNAS[tipoSeleccionado],
            datos: data.datos as FilaPlana[],
            nombreArchivo: nombreArchivo(tipoSeleccionado, fechaDesde, fechaHasta),
        };

        try {
            if (formato === 'pdf') exportarPDF(config);
            else exportarExcel(config);
            toast.success(`Reporte ${formato.toUpperCase()} descargado`, { description: config.nombreArchivo });
        } catch (error) {
            toast.error(`No se pudo generar el ${formato.toUpperCase()}`, {
                description: error instanceof Error ? error.message : 'Intenta nuevamente',
            });
        }
    };

    const hayDatos = data && data.datos.length > 0;

    return (
        <div className="mx-auto max-w-7xl space-y-8 pb-12 animate-fadeIn">
            <PageHeader
                icon={FileText}
                title="Centro de Reportes"
                description="Genera reportes operativos y estratégicos con opciones avanzadas de filtrado y exportación."
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* {TIPOS_REPORTE.map((t) => (
                    <SelectableStatCard
                        key={t.id}
                        variant="descriptive"
                        icon={t.icon}
                        tone={tipoSeleccionado === t.id ? 'brand' : 'neutral'}
                        label={t.label}
                        description={t.descripcion}
                        selected={tipoSeleccionado === t.id}
                        onClick={() => { handleCambioTipo(t.id); }}
                    />
                ))} */}
                {ORDEN_TIPOS_REPORTE.map((id) => {
                    const t = TIPOS_REPORTE[id];
                    return (
                        <SelectableStatCard
                            key={id}
                            variant="descriptive"
                            icon={t.icon}
                            tone={tipoSeleccionado === id ? 'brand' : 'neutral'}
                            label={t.label}
                            description={t.descripcion}
                            selected={tipoSeleccionado === id}
                            onClick={() => { handleCambioTipo(id); }}
                        />
                    );
                })}
            </div>

            <div className="bg-surface-main rounded-2xl border border-ui-border shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-ui-divider bg-surface-muted/50 flex items-center gap-2">
                    <Filter className="h-4 w-4 text-text-muted" />
                    <h2 className="text-sm font-bold text-text-main uppercase tracking-wider">Filtros de consulta</h2>
                </div>

                <div className="p-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {tipo.tieneFechas && (
                            <>
                                <div>
                                    <label htmlFor="reporte-fecha-desde" className={labelStyles}>Fecha desde <span className="text-red-500">*</span></label>
                                    <input
                                        id="reporte-fecha-desde"
                                        type="date"
                                        value={fechaDesde}
                                        max={fechaHasta}
                                        onChange={(e) => { setFechaDesde(e.target.value); setConsultarAhora(false); }}
                                        className={inputStyles}
                                    />
                                </div>
                                <div>
                                    <label htmlFor="reporte-fecha-hasta" className={labelStyles}>Fecha hasta <span className="text-red-500">*</span></label>
                                    <input
                                        id="reporte-fecha-hasta"
                                        type="date"
                                        value={fechaHasta}
                                        min={fechaDesde}
                                        max={obtenerFechaHoyLocal()}
                                        onChange={(e) => { setFechaHasta(e.target.value); setConsultarAhora(false); }}
                                        className={inputStyles}
                                    />
                                </div>
                            </>
                        )}

                        {tipoSeleccionado !== 'tecnicos' && (
                            <div>
                                <label htmlFor="reporte-area" className={labelStyles}>Área</label>
                                <select id="reporte-area" value={areaId} onChange={(e) => { setAreaId(e.target.value); setConsultarAhora(false); }} className={inputStyles}>
                                    <option value="">Todas las áreas</option>
                                    {areas.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
                                </select>
                            </div>
                        )}

                        {(tipoSeleccionado === 'tickets' || tipoSeleccionado === 'mantenimientos' || tipoSeleccionado === 'tecnicos') && (
                            <div>
                                <label htmlFor="reporte-tecnico" className={labelStyles}>Técnico</label>
                                <select id="reporte-tecnico" value={tecnicoId} onChange={(e) => { setTecnicoId(e.target.value); setConsultarAhora(false); }} className={inputStyles}>
                                    <option value="">Todos los técnicos</option>
                                    {tecnicos.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
                                </select>
                            </div>
                        )}

                        {tipoSeleccionado === 'tickets' && (
                            <div>
                                <label htmlFor="reporte-tickets-estado" className={labelStyles}>Estado</label>
                                <select id="reporte-tickets-estado" value={estadoFiltro} onChange={(e) => { setEstadoFiltro(e.target.value); setConsultarAhora(false); }} className={inputStyles}>
                                    <option value="">Todos</option>
                                    {['PENDIENTE', 'ASIGNADO', 'EN_PROGRESO', 'EN_ESPERA', 'RESUELTO', 'CERRADO', 'CANCELADO'].map((e) => (
                                        <option key={e} value={e}>{e.replace('_', ' ')}</option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {tipoSeleccionado === 'tickets' && (
                            <div>
                                <label htmlFor="reporte-tickets-prioridad" className={labelStyles}>Prioridad</label>
                                <select id="reporte-tickets-prioridad" value={prioridad} onChange={(e) => { setPrioridad(e.target.value); setConsultarAhora(false); }} className={inputStyles}>
                                    <option value="">Todas</option>
                                    {['BAJA', 'MEDIA', 'ALTA', 'CRITICA'].map((p) => <option key={p} value={p}>{p}</option>)}
                                </select>
                            </div>
                        )}

                        {tipoSeleccionado === 'inventario' && (
                            <div>
                                <label htmlFor="reporte-inventario-estado" className={labelStyles}>Estado</label>
                                <select id="reporte-inventario-estado" value={estadoFiltro} onChange={(e) => { setEstadoFiltro(e.target.value); setConsultarAhora(false); }} className={inputStyles}>
                                    <option value="">Todos</option>
                                    {['OPERATIVO', 'EN_MANTENIMIENTO', 'EN_ALMACEN', 'DE_BAJA'].map((e) => (
                                        <option key={e} value={e}>{e.replace('_', ' ')}</option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {tipoSeleccionado === 'mantenimientos' && (
                            <div>
                                <label htmlFor="reporte-mantenimientos-estado" className={labelStyles}>Estado</label>
                                <select id="reporte-mantenimientos-estado" value={estadoFiltro} onChange={(e) => { setEstadoFiltro(e.target.value); setConsultarAhora(false); }} className={inputStyles}>
                                    <option value="">Todos</option>
                                    {['PROGRAMADO', 'EN_EJECUCION', 'FINALIZADO', 'CANCELADO'].map((e) => (
                                        <option key={e} value={e}>{e.replace('_', ' ')}</option>
                                    ))}
                                </select>
                            </div>
                        )}
                    </div>

                    {tipo.tieneFechas && (
                        <div className="mt-5 flex items-start gap-2 text-text-muted bg-surface-muted/50 p-3 rounded-lg border border-ui-divider">
                            <Filter className="h-4 w-4 flex-shrink-0 mt-0.5 text-text-placeholder" />
                            <p className="text-xs leading-relaxed">
                                El rango máximo de consulta recomendado es de 12 meses. Para extraer históricos completos por períodos más largos, genera reportes fragmentados por año para asegurar un rendimiento óptimo.
                            </p>
                        </div>
                    )}

                    <div className="mt-6 pt-6 border-t border-ui-divider flex justify-end">
                        <Button icon={Eye} isLoading={isLoading} responsiveWidth onClick={handleGenerar}>
                            {isLoading ? 'Generando datos...' : 'Generar reporte'}
                        </Button>
                    </div>
                </div>
            </div>

            {isError && (
                <ErrorState
                    title="Error al procesar la solicitud"
                    // message={(error)?.message ?? 'Ocurrió un problema de conectividad o validación. Verifica tus filtros e intenta nuevamente.'}
                    message={error.message || 'Ocurrió un problema de conectividad o validación. Verifica tus filtros e intenta nuevamente.'}

                />
            )}

            {/* {hayDatos && data && ( */}
            {hayDatos && (
                <div className="bg-surface-main rounded-2xl border border-ui-border shadow-md overflow-hidden animate-fadeIn">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-6 py-4 border-b border-ui-divider bg-surface-main">
                        <div>
                            <h3 className="text-base font-bold text-text-main">{data.metadatos.titulo}</h3>
                            <div className="flex items-center gap-2 mt-1">
                                <span className="inline-flex items-center rounded-full bg-brand-primary/10 px-2.5 py-0.5 text-xs font-semibold text-brand-primary">
                                    {data.metadatos.total_registros.toLocaleString()} registros
                                </span>
                                <span className="text-xs text-text-muted">• {data.metadatos.filtros_aplicados}</span>
                            </div>
                        </div>

                        <div className="flex items-center gap-3">
                            <Button variant="subtle" tone="emerald" icon={FileSpreadsheet} onClick={() => { handleExportar('excel'); }} className="flex-1 sm:flex-none">
                                <span className="hidden sm:inline">Exportar</span> Excel
                            </Button>
                            <Button variant="subtle" tone="rose" icon={FileDown} onClick={() => { handleExportar('pdf'); }} className="flex-1 sm:flex-none">
                                <span className="hidden sm:inline">Exportar</span> PDF
                            </Button>
                        </div>
                    </div>

                    <div className="overflow-x-auto max-h-[500px] overflow-y-auto scrollbar-thin-app">
                        <table className="min-w-full text-sm divide-y divide-ui-divider">
                            <thead className="sticky top-0 z-10">
                                <tr>
                                    {COLUMNAS[tipoSeleccionado].map((col) => (
                                        <th
                                            key={col.dataKey}
                                            scope="col"
                                            className="px-4 py-3.5 text-left font-bold text-text-muted uppercase tracking-wider whitespace-nowrap bg-surface-main/95 backdrop-blur-sm border-b border-ui-border"
                                        >
                                            {col.header}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-ui-divider">
                                {(data.datos as FilaPlana[]).slice(0, 50).map((fila, i) => (
                                    <tr key={i} className="hover:bg-surface-rowHover transition-colors duration-150 group">
                                        {COLUMNAS[tipoSeleccionado].map((col) => {
                                            const val = fila[col.dataKey];
                                            return (
                                                <td key={col.dataKey} className="px-4 py-3 text-text-main whitespace-nowrap max-w-[250px] truncate" title={String(val ?? '')}>
                                                    {/* {val === null || val === undefined ? <span className="text-text-placeholder">—</span> : String(val)} */}
                                                    {val === null ? <span className="text-text-placeholder">—</span> : String(val)}
                                                </td>
                                            );
                                        })}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {data.datos.length > 50 && (
                        <div className="px-6 py-4 border-t border-ui-border bg-surface-muted flex items-center gap-3">
                            <div className="p-1.5 bg-brand-primary/10 text-brand-primary rounded-lg">
                                <Download className="h-4 w-4" />
                            </div>
                            <p className="text-sm text-text-muted">
                                Mostrando previsualización de <strong className="text-text-main">50 de {data.datos.length.toLocaleString()}</strong> resultados. Utiliza los botones de exportación superior para obtener el informe completo.
                            </p>
                        </div>
                    )}
                </div>
            )}

            {consultarAhora && !isLoading && !isError && data?.datos.length === 0 && (
                <div className="rounded-2xl border-2 border-dashed border-ui-border bg-surface-muted/50 animate-fadeIn">
                    <EmptyState
                        icon={FileText}
                        title="Sin resultados"
                        description="No se encontraron registros que coincidan con los filtros aplicados. Intenta ampliar el rango de fechas o limpiar algunas condiciones."
                    />
                </div>
            )}
        </div>
    );
};