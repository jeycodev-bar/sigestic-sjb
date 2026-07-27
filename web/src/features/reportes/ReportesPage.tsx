// web/src/features/reportes/ReportesPage.tsx
import { useState } from 'react';
import {
    FileText, Download, Loader2, AlertCircle,
    Ticket, Monitor, Wrench, Users,
    FileSpreadsheet, FileDown, Eye,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { ReportesAPI } from './api/reportes.api';
import { exportarPDF, exportarExcel } from './lib/exportadores';
import { useAreas } from '../catalogos/hooks/useCatalogos';
import { useTecnicos } from '../catalogos/hooks/useCatalogos';
import type {
    FiltrosReporteTickets,
    FiltrosReporteInventario,
    FiltrosReporteMantenimientos,
    FiltrosReporteTecnicos,
    ResultadoReporte,     // ← tipo unión nuevo
    FilaPlana,            // ← tipo base para las filas
    // MetadatosReporte,
} from './types/reporte.types';

// ── Tipos de reporte disponibles ──────────────────────────────────────────────
type TipoReporte = 'tickets' | 'inventario' | 'mantenimientos' | 'tecnicos';

const TIPOS_REPORTE: {
    id: TipoReporte;
    label: string;
    descripcion: string;
    icon: React.ElementType;
    tieneFechas: boolean;
}[] = [
        {
            id: 'tickets',
            label: 'Tickets de soporte',
            descripcion: 'Todas las incidencias registradas con estado, tiempos y evaluaciones',
            icon: Ticket,
            tieneFechas: true,
        },
        {
            id: 'inventario',
            label: 'Inventario TIC',
            descripcion: 'Estado actual del parque tecnológico con valoración patrimonial',
            icon: Monitor,
            tieneFechas: false,
        },
        {
            id: 'mantenimientos',
            label: 'Mantenimientos',
            descripcion: 'Intervenciones técnicas preventivas y correctivas por período',
            icon: Wrench,
            tieneFechas: true,
        },
        {
            id: 'tecnicos',
            label: 'Rendimiento de técnicos',
            descripcion: 'Métricas de productividad y satisfacción por técnico en el período',
            icon: Users,
            tieneFechas: true,
        },
    ];

// ── Columnas por tipo de reporte ──────────────────────────────────────────────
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

// ── Helpers ───────────────────────────────────────────────────────────────────

// Primer día del mes actual en ISO
function primerDiaMes(): string {
    const d = new Date();
    d.setDate(1);
    d.setHours(0, 0, 0, 0);
    return d.toISOString().slice(0, 10);
}

// Hoy en ISO
function hoy(): string {
    return new Date().toISOString().slice(0, 10);
}

// Convierte YYYY-MM-DD a datetime ISO para el backend
function aDatetimeISO(fecha: string, esHasta = false): string {
    return esHasta
        ? `${fecha}T23:59:59.000Z`
        : `${fecha}T00:00:00.000Z`;
}

function nombreArchivo(tipo: TipoReporte, desde?: string, hasta?: string): string {
    const sufijo = desde && hasta
        ? `_${desde}_al_${hasta}`
        : `_${hoy()}`;
    return `SIGETIC_${tipo.toUpperCase()}${sufijo}`;
}

// ── Componente principal ──────────────────────────────────────────────────────
export const ReportesPage = () => {
    const [tipoSeleccionado, setTipoSeleccionado] = useState<TipoReporte>('tickets');
    const [fechaDesde, setFechaDesde] = useState(primerDiaMes());
    const [fechaHasta, setFechaHasta] = useState(hoy());

    // Filtros opcionales
    const [areaId, setAreaId] = useState('');
    const [tecnicoId, setTecnicoId] = useState('');
    const [estadoFiltro, setEstadoFiltro] = useState('');
    const [prioridad, setPrioridad] = useState('');

    // Bandera de consulta — el usuario debe hacer clic en "Generar" explícitamente
    const [consultarAhora, setConsultarAhora] = useState(false);

    const { data: areas = [] } = useAreas();
    const { data: tecnicos = [] } = useTecnicos();

    const tipo = TIPOS_REPORTE.find((t) => t.id === tipoSeleccionado)!;

    // ── Construcción dinámica de filtros ──────────────────────────────────────
    const filtrosTickets: FiltrosReporteTickets = {
        fecha_desde: aDatetimeISO(fechaDesde),
        fecha_hasta: aDatetimeISO(fechaHasta, true),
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
        fecha_desde: aDatetimeISO(fechaDesde),
        fecha_hasta: aDatetimeISO(fechaHasta, true),
        ...(tecnicoId && { tecnico_id: tecnicoId }),
        ...(estadoFiltro && { estado: estadoFiltro as FiltrosReporteMantenimientos['estado'] }),
    };

    const filtrosTecnicos: FiltrosReporteTecnicos = {
        fecha_desde: aDatetimeISO(fechaDesde),
        fecha_hasta: aDatetimeISO(fechaHasta, true),
        ...(tecnicoId && { tecnico_id: tecnicoId }),
    };

    // ── Consulta unificada con React Query ────────────────────────────────────
    // Reemplaza la declaración de useQuery por esta:
    const {
        data,
        isLoading,
        isError,
        error,
        refetch,
    } = useQuery<ResultadoReporte>({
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
        // Si ya estaba consultando el mismo tipo, forzamos refetch
        if (consultarAhora) refetch();
    };

    // Resetear la consulta cuando cambia el tipo o los filtros
    const handleCambioTipo = (tipo: TipoReporte) => {
        setTipoSeleccionado(tipo);
        setConsultarAhora(false);
        setEstadoFiltro('');
        setPrioridad('');
    };

    // ── Exportación ───────────────────────────────────────────────────────────
    const handleExportar = (formato: 'pdf' | 'excel') => {
        if (!data) return;

        const config = {
            metadatos: data.metadatos,
            columnas: COLUMNAS[tipoSeleccionado],
            // El cast es seguro porque todas las FilaReporte* extienden FilaPlana
            datos: data.datos as FilaPlana[],
            nombreArchivo: nombreArchivo(tipoSeleccionado, fechaDesde, fechaHasta),
        };

        if (formato === 'pdf') exportarPDF(config);
        else exportarExcel(config);
    };

    const hayDatos = data && data.datos.length > 0;

    return (
        <div className="space-y-6">

            {/* Encabezado */}
            <div>
                <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <FileText className="h-6 w-6 text-blue-600" />
                    Reportes
                </h1>
                <p className="text-sm text-gray-500 mt-0.5">
                    Genera reportes exportables en PDF o Excel con filtros personalizados
                </p>
            </div>

            {/* Selector de tipo de reporte */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {TIPOS_REPORTE.map((t) => {
                    const Icon = t.icon;
                    const activo = tipoSeleccionado === t.id;
                    return (
                        <button
                            key={t.id}
                            onClick={() => handleCambioTipo(t.id)}
                            className={`
                                flex flex-col items-start gap-2 p-4 rounded-xl border text-left
                                transition-all
                                ${activo
                                    ? 'border-blue-500 bg-blue-50 shadow-sm'
                                    : 'border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50'
                                }
                            `}
                        >
                            <div className={`h-9 w-9 rounded-lg flex items-center justify-center ${activo ? 'bg-blue-100' : 'bg-gray-100'}`}>
                                <Icon className={`h-5 w-5 ${activo ? 'text-blue-600' : 'text-gray-500'}`} />
                            </div>
                            <div>
                                <p className={`text-sm font-semibold ${activo ? 'text-blue-900' : 'text-gray-900'}`}>
                                    {t.label}
                                </p>
                                <p className="text-xs text-gray-500 mt-0.5 leading-tight">
                                    {t.descripcion}
                                </p>
                            </div>
                        </button>
                    );
                })}
            </div>

            {/* Panel de filtros */}
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
                <h2 className="text-sm font-semibold text-gray-900 mb-4">
                    Configurar filtros
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">

                    {/* Rango de fechas — solo para reportes temporales */}
                    {tipo.tieneFechas && (
                        <>
                            <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">
                                    Fecha desde <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="date"
                                    value={fechaDesde}
                                    max={fechaHasta}
                                    onChange={(e) => {
                                        setFechaDesde(e.target.value);
                                        setConsultarAhora(false);
                                    }}
                                    className="block w-full rounded-md border border-gray-300 py-2 px-3 text-sm focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-gray-600 mb-1">
                                    Fecha hasta <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="date"
                                    value={fechaHasta}
                                    min={fechaDesde}
                                    max={hoy()}
                                    onChange={(e) => {
                                        setFechaHasta(e.target.value);
                                        setConsultarAhora(false);
                                    }}
                                    className="block w-full rounded-md border border-gray-300 py-2 px-3 text-sm focus:ring-2 focus:ring-blue-500"
                                />
                            </div>
                        </>
                    )}

                    {/* Área */}
                    {tipoSeleccionado !== 'tecnicos' && (
                        <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">
                                Área
                            </label>
                            <select
                                value={areaId}
                                onChange={(e) => { setAreaId(e.target.value); setConsultarAhora(false); }}
                                className="block w-full rounded-md border border-gray-300 py-2 px-3 text-sm focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="">Todas las áreas</option>
                                {areas.map((a) => (
                                    <option key={a.id} value={a.id}>{a.nombre}</option>
                                ))}
                            </select>
                        </div>
                    )}

                    {/* Técnico */}
                    {(tipoSeleccionado === 'tickets' || tipoSeleccionado === 'mantenimientos' || tipoSeleccionado === 'tecnicos') && (
                        <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">
                                Técnico
                            </label>
                            <select
                                value={tecnicoId}
                                onChange={(e) => { setTecnicoId(e.target.value); setConsultarAhora(false); }}
                                className="block w-full rounded-md border border-gray-300 py-2 px-3 text-sm focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="">Todos los técnicos</option>
                                {tecnicos.map((t) => (
                                    <option key={t.id} value={t.id}>{t.nombre}</option>
                                ))}
                            </select>
                        </div>
                    )}

                    {/* Estado — varía por tipo */}
                    {tipoSeleccionado === 'tickets' && (
                        <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Estado</label>
                            <select
                                value={estadoFiltro}
                                onChange={(e) => { setEstadoFiltro(e.target.value); setConsultarAhora(false); }}
                                className="block w-full rounded-md border border-gray-300 py-2 px-3 text-sm focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="">Todos</option>
                                {['PENDIENTE', 'ASIGNADO', 'EN_PROGRESO', 'EN_ESPERA', 'RESUELTO', 'CERRADO', 'CANCELADO'].map((e) => (
                                    <option key={e} value={e}>{e}</option>
                                ))}
                            </select>
                        </div>
                    )}

                    {tipoSeleccionado === 'tickets' && (
                        <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Prioridad</label>
                            <select
                                value={prioridad}
                                onChange={(e) => { setPrioridad(e.target.value); setConsultarAhora(false); }}
                                className="block w-full rounded-md border border-gray-300 py-2 px-3 text-sm focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="">Todas</option>
                                {['BAJA', 'MEDIA', 'ALTA', 'CRITICA'].map((p) => (
                                    <option key={p} value={p}>{p}</option>
                                ))}
                            </select>
                        </div>
                    )}

                    {tipoSeleccionado === 'inventario' && (
                        <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Estado</label>
                            <select
                                value={estadoFiltro}
                                onChange={(e) => { setEstadoFiltro(e.target.value); setConsultarAhora(false); }}
                                className="block w-full rounded-md border border-gray-300 py-2 px-3 text-sm focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="">Todos</option>
                                {['OPERATIVO', 'EN_MANTENIMIENTO', 'EN_ALMACEN', 'DE_BAJA'].map((e) => (
                                    <option key={e} value={e}>{e}</option>
                                ))}
                            </select>
                        </div>
                    )}

                    {tipoSeleccionado === 'mantenimientos' && (
                        <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Estado</label>
                            <select
                                value={estadoFiltro}
                                onChange={(e) => { setEstadoFiltro(e.target.value); setConsultarAhora(false); }}
                                className="block w-full rounded-md border border-gray-300 py-2 px-3 text-sm focus:ring-2 focus:ring-blue-500"
                            >
                                <option value="">Todos</option>
                                {['PROGRAMADO', 'EN_EJECUCION', 'FINALIZADO', 'CANCELADO'].map((e) => (
                                    <option key={e} value={e}>{e}</option>
                                ))}
                            </select>
                        </div>
                    )}
                </div>

                {/* Nota sobre límite de rango */}
                {tipo.tieneFechas && (
                    <p className="mt-3 text-xs text-gray-400 flex items-center gap-1.5">
                        <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
                        El rango máximo es de 12 meses. Para períodos más largos, genera reportes por año.
                    </p>
                )}

                {/* Botón generar */}
                <div className="mt-5 pt-4 border-t flex justify-end">
                    <button
                        onClick={handleGenerar}
                        disabled={isLoading}
                        className="flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-70 transition-colors"
                    >
                        {isLoading
                            ? <Loader2 className="h-4 w-4 animate-spin" />
                            : <Eye className="h-4 w-4" />
                        }
                        {isLoading ? 'Generando...' : 'Generar reporte'}
                    </button>
                </div>
            </div>

            {/* Error de volumen u otro */}
            {isError && (
                <div className="flex items-start gap-3 p-4 bg-red-50 rounded-xl border border-red-200 text-red-700">
                    <AlertCircle className="h-5 w-5 flex-shrink-0 mt-0.5" />
                    <div>
                        <p className="text-sm font-semibold">No se pudo generar el reporte</p>
                        <p className="text-xs mt-0.5">
                            {(error as Error)?.message ?? 'Verifica los filtros e intenta de nuevo.'}
                        </p>
                    </div>
                </div>
            )}

            {/* Resultado — previsualización y exportación */}
            {hayDatos && data && (
                <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">

                    {/* Barra de acciones */}
                    <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-gray-100 bg-gray-50">
                        <div>
                            <p className="text-sm font-semibold text-gray-900">
                                {data.metadatos.titulo}
                            </p>
                            <p className="text-xs text-gray-500 mt-0.5">
                                {data.metadatos.total_registros.toLocaleString()} registros ·{' '}
                                {data.metadatos.filtros_aplicados}
                            </p>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => handleExportar('excel')}
                                className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-green-700 border border-green-300 bg-green-50 rounded-md hover:bg-green-100 transition-colors"
                            >
                                <FileSpreadsheet className="h-4 w-4" />
                                Excel
                            </button>
                            <button
                                onClick={() => handleExportar('pdf')}
                                className="flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-red-700 border border-red-300 bg-red-50 rounded-md hover:bg-red-100 transition-colors"
                            >
                                <FileDown className="h-4 w-4" />
                                PDF
                            </button>
                        </div>
                    </div>

                    {/* Preview de la tabla — primeros 50 registros */}
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200 text-xs">
                            <thead className="bg-gray-50">
                                <tr>
                                    {COLUMNAS[tipoSeleccionado].map((col) => (
                                        <th
                                            key={col.dataKey}
                                            className="px-3 py-2.5 text-left font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap"
                                        >
                                            {col.header}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-100">
                                {(data.datos as FilaPlana[])
                                    .slice(0, 50)
                                    .map((fila, i) => (
                                        <tr key={i} className="hover:bg-gray-50 transition-colors">
                                            {COLUMNAS[tipoSeleccionado].map((col) => {
                                                const val = fila[col.dataKey];
                                                return (
                                                    <td
                                                        key={col.dataKey}
                                                        className="px-3 py-2 text-gray-700 whitespace-nowrap max-w-xs truncate"
                                                    >
                                                        {val === null || val === undefined ? '—' : String(val)}
                                                    </td>
                                                );
                                            })}
                                        </tr>
                                    ))
                                }
                            </tbody>
                        </table>
                    </div>

                    {/* Aviso si hay más de 50 */}
                    {data.datos.length > 50 && (
                        <div className="px-5 py-3 border-t border-gray-100 bg-blue-50">
                            <p className="text-xs text-blue-700 flex items-center gap-1.5">
                                <Download className="h-3.5 w-3.5 flex-shrink-0" />
                                Mostrando los primeros 50 de{' '}
                                {data.datos.length.toLocaleString()} registros.
                                Exporta en PDF o Excel para ver el reporte completo.
                            </p>
                        </div>
                    )}
                </div>
            )}

            {/* Estado vacío */}
            {consultarAhora && !isLoading && !isError && data && data.datos.length === 0 && (
                <div className="flex flex-col items-center justify-center h-40 bg-white rounded-xl border border-gray-200 gap-3">
                    <FileText className="h-10 w-10 text-gray-300" />
                    <p className="text-sm text-gray-500">
                        No se encontraron registros con los filtros aplicados
                    </p>
                </div>
            )}
        </div>
    );
};