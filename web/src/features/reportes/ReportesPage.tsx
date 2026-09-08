// web/src/features/reportes/ReportesPage.tsx
import { useState } from 'react';
import {
    FileText, Download, Loader2, AlertCircle,
    Ticket, Monitor, Wrench, Users,
    FileSpreadsheet, FileDown, Eye, Filter,
    CheckCircle2,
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

type TipoReporte = 'tickets' | 'inventario' | 'mantenimientos' | 'tecnicos';

const TIPOS_REPORTE: {
    id: TipoReporte;
    label: string;
    descripcion: string;
    icon: React.ElementType;
    tieneFechas: boolean;
}[] = [
        { id: 'tickets', label: 'Tickets de soporte', descripcion: 'Todas las incidencias con estado, tiempos y evaluaciones', icon: Ticket, tieneFechas: true },
        { id: 'inventario', label: 'Inventario TIC', descripcion: 'Estado actual del parque tecnológico y valor patrimonial', icon: Monitor, tieneFechas: false },
        { id: 'mantenimientos', label: 'Mantenimientos', descripcion: 'Intervenciones técnicas preventivas y correctivas', icon: Wrench, tieneFechas: true },
        { id: 'tecnicos', label: 'Rendimiento', descripcion: 'Métricas de productividad y satisfacción por técnico', icon: Users, tieneFechas: true },
    ];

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

    const tipo = TIPOS_REPORTE.find((t) => t.id === tipoSeleccionado)!;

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

    const handleGenerar = () => {
        setConsultarAhora(true);
        if (consultarAhora) refetch();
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

            <div className="flex flex-col gap-1.5">
                <h1 className="text-3xl font-extrabold text-text-main tracking-tight flex items-center gap-3">
                    <div className="p-2.5 bg-brand-primary/10 rounded-xl">
                        <FileText className="h-7 w-7 text-brand-primary" />
                    </div>
                    Centro de Reportes
                </h1>
                <p className="text-base text-text-muted max-w-2xl ml-1">
                    Genera reportes operativos y estratégicos con opciones avanzadas de filtrado y exportación.
                </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {TIPOS_REPORTE.map((t) => {
                    const Icon = t.icon;
                    const activo = tipoSeleccionado === t.id;
                    return (
                        <button
                            key={t.id}
                            onClick={() => handleCambioTipo(t.id)}
                            className={`
                                group relative flex flex-col items-start gap-3 p-5 rounded-2xl text-left transition-all duration-200 outline-none
                                ${activo
                                    ? 'bg-surface-main border-2 border-brand-primary shadow-md ring-4 ring-brand-primary/10'
                                    : 'bg-surface-main border-2 border-transparent shadow-sm hover:border-ui-border hover:shadow-md hover:bg-surface-muted/50'
                                }
                            `}
                        >
                            {activo && (
                                <div className="absolute top-4 right-4 text-brand-primary">
                                    <CheckCircle2 className="h-5 w-5" />
                                </div>
                            )}
                            <div className={`h-12 w-12 rounded-xl flex items-center justify-center transition-colors ${activo ? 'bg-brand-primary text-white shadow-inner' : 'bg-surface-muted text-text-muted group-hover:bg-surface-hover group-hover:text-text-main'}`}>
                                <Icon className="h-6 w-6" />
                            </div>
                            <div>
                                <p className={`text-base font-bold mb-1 ${activo ? 'text-text-main' : 'text-text-main/90'}`}>{t.label}</p>
                                <p className="text-xs text-text-muted leading-relaxed pr-2">{t.descripcion}</p>
                            </div>
                        </button>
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
                                    <label className={labelStyles}>Fecha desde <span className="text-red-500">*</span></label>
                                    <input
                                        type="date"
                                        value={fechaDesde}
                                        max={fechaHasta}
                                        onChange={(e) => { setFechaDesde(e.target.value); setConsultarAhora(false); }}
                                        className={inputStyles}
                                    />
                                </div>
                                <div>
                                    <label className={labelStyles}>Fecha hasta <span className="text-red-500">*</span></label>
                                    <input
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
                                <label className={labelStyles}>Área</label>
                                <select value={areaId} onChange={(e) => { setAreaId(e.target.value); setConsultarAhora(false); }} className={inputStyles}>
                                    <option value="">Todas las áreas</option>
                                    {areas.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
                                </select>
                            </div>
                        )}

                        {(tipoSeleccionado === 'tickets' || tipoSeleccionado === 'mantenimientos' || tipoSeleccionado === 'tecnicos') && (
                            <div>
                                <label className={labelStyles}>Técnico</label>
                                <select value={tecnicoId} onChange={(e) => { setTecnicoId(e.target.value); setConsultarAhora(false); }} className={inputStyles}>
                                    <option value="">Todos los técnicos</option>
                                    {tecnicos.map((t) => <option key={t.id} value={t.id}>{t.nombre}</option>)}
                                </select>
                            </div>
                        )}

                        {tipoSeleccionado === 'tickets' && (
                            <div>
                                <label className={labelStyles}>Estado</label>
                                <select value={estadoFiltro} onChange={(e) => { setEstadoFiltro(e.target.value); setConsultarAhora(false); }} className={inputStyles}>
                                    <option value="">Todos</option>
                                    {['PENDIENTE', 'ASIGNADO', 'EN_PROGRESO', 'EN_ESPERA', 'RESUELTO', 'CERRADO', 'CANCELADO'].map((e) => (
                                        <option key={e} value={e}>{e.replace('_', ' ')}</option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {tipoSeleccionado === 'tickets' && (
                            <div>
                                <label className={labelStyles}>Prioridad</label>
                                <select value={prioridad} onChange={(e) => { setPrioridad(e.target.value); setConsultarAhora(false); }} className={inputStyles}>
                                    <option value="">Todas</option>
                                    {['BAJA', 'MEDIA', 'ALTA', 'CRITICA'].map((p) => <option key={p} value={p}>{p}</option>)}
                                </select>
                            </div>
                        )}

                        {tipoSeleccionado === 'inventario' && (
                            <div>
                                <label className={labelStyles}>Estado</label>
                                <select value={estadoFiltro} onChange={(e) => { setEstadoFiltro(e.target.value); setConsultarAhora(false); }} className={inputStyles}>
                                    <option value="">Todos</option>
                                    {['OPERATIVO', 'EN_MANTENIMIENTO', 'EN_ALMACEN', 'DE_BAJA'].map((e) => (
                                        <option key={e} value={e}>{e.replace('_', ' ')}</option>
                                    ))}
                                </select>
                            </div>
                        )}

                        {tipoSeleccionado === 'mantenimientos' && (
                            <div>
                                <label className={labelStyles}>Estado</label>
                                <select value={estadoFiltro} onChange={(e) => { setEstadoFiltro(e.target.value); setConsultarAhora(false); }} className={inputStyles}>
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
                            <AlertCircle className="h-4 w-4 flex-shrink-0 mt-0.5 text-text-placeholder" />
                            <p className="text-xs leading-relaxed">
                                El rango máximo de consulta recomendado es de 12 meses. Para extraer históricos completos por períodos más largos, genera reportes fragmentados por año para asegurar un rendimiento óptimo.
                            </p>
                        </div>
                    )}

                    <div className="mt-6 pt-6 border-t border-ui-divider flex justify-end">
                        <button
                            onClick={handleGenerar}
                            disabled={isLoading}
                            // className="group relative flex items-center justify-center gap-2.5 px-7 py-3
                            // text-sm font-bold text-white bg-brand-primary rounded-xl hover:shadow-glow
                            // hover:brightness-105 active:scale-[0.98] disabled:opacity-70 disabled:active:scale-100
                            // shadow-sm transition-all duration-300 w-full sm:w-auto"
                            className="btn flex items-center justify-center gap-2 px-5 py-2.5 font-medium 
                            hover:scale-105 text-sm w-full sm:w-auto"
                        >
                            {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> :
                                <Eye className="h-5 w-5 group-hover:scale-110 transition-transform" />}
                            {isLoading ? 'Generando datos...' : 'Generar reporte'}
                        </button>
                    </div>
                </div>
            </div>

            {isError && (
                <div className="flex items-start gap-4 p-5 bg-rose-500/5 rounded-2xl border border-rose-500/20 text-rose-800 dark:text-rose-400 shadow-sm animate-fadeInScale">
                    <AlertCircle className="h-6 w-6 flex-shrink-0 text-rose-600 dark:text-rose-400" />
                    <div>
                        <p className="text-sm font-bold">Error al procesar la solicitud</p>
                        <p className="text-sm mt-1 text-rose-700/90 dark:text-rose-400/90">
                            {(error as Error)?.message ?? 'Ocurrió un problema de conectividad o validación. Verifica tus filtros e intenta nuevamente.'}
                        </p>
                    </div>
                </div>
            )}

            {hayDatos && data && (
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
                            <button
                                onClick={() => handleExportar('excel')}
                                className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded-xl hover:bg-emerald-500/20 transition-colors shadow-sm"
                            >
                                <FileSpreadsheet className="h-4 w-4" />
                                <span className="hidden sm:inline">Exportar</span> Excel
                            </button>
                            <button
                                onClick={() => handleExportar('pdf')}
                                className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold text-rose-700 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl hover:bg-rose-500/20 transition-colors shadow-sm"
                            >
                                <FileDown className="h-4 w-4" />
                                <span className="hidden sm:inline">Exportar</span> PDF
                            </button>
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
                                                    {val === null || val === undefined ? <span className="text-text-placeholder">—</span> : String(val)}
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

            {consultarAhora && !isLoading && !isError && data && data.datos.length === 0 && (
                <div className="flex flex-col items-center justify-center p-12 bg-surface-muted/50 rounded-2xl border-2 border-dashed border-ui-border animate-fadeIn">
                    <div className="h-16 w-16 bg-surface-main shadow-sm rounded-full flex items-center justify-center mb-4">
                        <FileText className="h-8 w-8 text-text-placeholder" />
                    </div>
                    <h3 className="text-lg font-bold text-text-main mb-1">Sin resultados</h3>
                    <p className="text-sm text-text-muted max-w-md text-center">
                        No se encontraron registros que coincidan con los filtros aplicados. Intenta ampliar el rango de fechas o limpiar algunas condiciones.
                    </p>
                </div>
            )}
        </div>
    );
};