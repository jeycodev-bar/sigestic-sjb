// web/src/features/configuracion/ConfiguracionPage.tsx
import { useState, useMemo } from 'react';
import {
    Settings, MapPin, Monitor, Tag,
    Plus, Pencil, CheckCircle2, XCircle,
    Loader2, AlertCircle, Users, Ticket,
} from 'lucide-react';
import { toast } from 'sonner';
import {
    useAreas, useCambiarEstadoArea,
    useCategoriasActivo, useCambiarEstadoCategoriaActivo, useCrearCategoriaActivo, useActualizarCategoriaActivo,
    useCategoriasProblema, useCambiarEstadoCategoriaProblema, useCrearCategoriaProblema, useActualizarCategoriaProblema,
} from './hooks/useConfiguracion';
import { AreaFormModal } from './components/AreaFormModal';
import { CategoriaFormModal } from './components/CategoriaFormModal';
import type { Area, CategoriaActivo, CategoriaProblema } from './api/configuracion.api';

import { ConfirmActionModal } from '../../components/ui/ConfirmActionModal';

type Tab = 'areas' | 'categorias-activo' | 'categorias-problema';

const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: 'areas', label: 'Áreas', icon: MapPin },
    { id: 'categorias-activo', label: 'Categorías de activos', icon: Monitor },
    { id: 'categorias-problema', label: 'Categorías de problemas', icon: Tag },
];

export const ConfiguracionPage = () => {
    const [tabActiva, setTabActiva] = useState<Tab>('areas');

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-text-main flex items-center gap-2">
                    <Settings className="h-6 w-6 text-brand-primary" />
                    Configuración del sistema
                </h1>
                <p className="text-sm text-text-muted mt-0.5">
                    Gestiona los catálogos maestros del sistema
                </p>
            </div>

            <div className="border-b border-ui-divider">
                <nav className="flex gap-1" aria-label="Tabs de configuración">
                    {TABS.map(({ id, label, icon: Icon }) => (
                        <button
                            key={id}
                            onClick={() => setTabActiva(id)}
                            className={`
                                flex items-center gap-2 px-4 py-3 text-sm font-medium
                                border-b-2 transition-colors whitespace-nowrap
                                ${tabActiva === id
                                    ? 'border-brand-primary text-brand-primary'
                                    : 'border-transparent text-text-muted hover:text-text-main hover:border-ui-border'
                                }
                            `}
                        >
                            <Icon className="h-4 w-4" />
                            {label}
                        </button>
                    ))}
                </nav>
            </div>

            {tabActiva === 'areas' && <TabAreas />}
            {tabActiva === 'categorias-activo' && <TabCategoriasActivo />}
            {tabActiva === 'categorias-problema' && <TabCategoriasProblema />}
        </div>
    );
};

const TabAreas = () => {
    const { data: areas = [], isLoading, isError } = useAreas();
    const cambiarEstado = useCambiarEstadoArea();

    const [modalAbierto, setModalAbierto] = useState(false);
    const [areaEditar, setAreaEditar] = useState<Area | null>(null);

    const [areaConfirmar, setAreaConfirmar] = useState<Area | null>(null);

    const abrirCrear = () => { setAreaEditar(null); setModalAbierto(true); };
    const abrirEditar = (area: Area) => { setAreaEditar(area); setModalAbierto(true); };
    const cerrar = () => { setModalAbierto(false); setAreaEditar(null); };

    // O(n) construcción, O(1) lookup — memoizado para no reconstruir en cada render
    const { areasRaiz, hijosPorPadre } = useMemo(() => {
        const mapa = new Map<string, Area[]>();
        const raiz: Area[] = [];

        for (const area of areas) {
            if (!area.area_padre) {
                raiz.push(area);
            } else {
                const padreId = area.area_padre.id;
                if (!mapa.has(padreId)) mapa.set(padreId, []);
                mapa.get(padreId)!.push(area);
            }
        }

        return { areasRaiz: raiz, hijosPorPadre: mapa };
    }, [areas]);

    return (
        <TabContainer
            titulo="Áreas organizacionales"
            descripcion="Define las áreas y subáreas de la municipalidad — soporta hasta 4 niveles jerárquicos"
            onNuevo={abrirCrear}
            labelNuevo="Nueva área"
            isLoading={isLoading}
            isError={isError}
        >
            {areas.length === 0 ? (
                <EmptyState mensaje="No hay áreas registradas" />
            ) : (
                <div className="divide-y divide-ui-divider">
                    {areasRaiz.map((area) => (
                        <NodoArea
                            key={area.id}
                            area={area}
                            nivel={0}
                            hijosPorPadre={hijosPorPadre}
                            onEditar={abrirEditar}
                            // onToggleEstado={(area) => cambiarEstado.mutate(
                            //     { id: area.id, activo: !area.activo },
                            //     { onSuccess: () => toast.success(`Área ${!area.activo ? 'activada' : 'desactivada'}`, { description: area.nombre }) }
                            // )}
                            onToggleEstado={(area) => setAreaConfirmar(area)}

                            isMutating={cambiarEstado.isPending}
                        />
                    ))}
                </div>
            )}

            {/* <AreaFormModal isOpen={modalAbierto} onClose={cerrar} areaEditar={areaEditar} /> */}
            <AreaFormModal
                key={modalAbierto ? (areaEditar?.id ?? 'nueva') : 'cerrada'}
                isOpen={modalAbierto}
                onClose={cerrar}
                areaEditar={areaEditar}
            />

            <ConfirmActionModal
                isOpen={!!areaConfirmar}
                onClose={() => setAreaConfirmar(null)}
                onConfirm={() => {
                    if (!areaConfirmar) return;
                    cambiarEstado.mutate(
                        { id: areaConfirmar.id, activo: !areaConfirmar.activo },
                        {
                            onSuccess: () => {
                                toast.success(`Área ${!areaConfirmar.activo ? 'activada' : 'desactivada'}`, { description: areaConfirmar.nombre });
                                setAreaConfirmar(null);
                            },
                        }
                    );
                }}
                titulo={areaConfirmar?.activo ? 'Desactivar área' : 'Activar área'}
                mensaje={
                    areaConfirmar?.activo
                        ? `¿Desactivar "${areaConfirmar?.nombre}"? Los usuarios de esta área seguirán activos, pero el área dejará de estar disponible para nuevas asignaciones.`
                        : `¿Activar "${areaConfirmar?.nombre}" nuevamente?`
                }
                isPending={cambiarEstado.isPending}
                variante={areaConfirmar?.activo ? 'danger' : 'default'}
                labelConfirmar={areaConfirmar?.activo ? 'Desactivar' : 'Activar'}
            />

        </TabContainer>
    );
};

interface NodoAreaProps {
    area: Area;
    nivel: number;
    hijosPorPadre: Map<string, Area[]>;
    onEditar: (area: Area) => void;
    onToggleEstado: (area: Area) => void;
    isMutating: boolean;
}

const NodoArea = ({ area, nivel, hijosPorPadre, onEditar, onToggleEstado, isMutating }: NodoAreaProps) => {
    const hijos = hijosPorPadre.get(area.id) ?? [];
    const tieneHijos = hijos.length > 0;
    const paddingLeft = 20 + nivel * 20;

    return (
        <>
            <div
                className={`
                    flex items-center justify-between py-3 pr-5 hover:bg-surface-rowHover
                    transition-colors group
                    ${!area.activo ? 'opacity-50' : ''}
                    ${nivel > 0 ? 'border-l-2 border-ui-divider ml-5' : ''}
                `}
                style={{ paddingLeft: `${paddingLeft}px` }}
            >
                <div className="flex items-center gap-2 min-w-0">
                    {nivel === 1 && <span className="text-text-placeholder flex-shrink-0 font-mono text-xs select-none">└─</span>}
                    {nivel === 2 && <span className="text-text-placeholder flex-shrink-0 font-mono text-xs select-none">└──</span>}
                    {nivel >= 3 && <span className="text-text-placeholder flex-shrink-0 font-mono text-xs select-none">└───</span>}

                    <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <p className={`text-sm font-medium text-text-main truncate ${nivel === 0 ? 'font-semibold' : ''}`}>
                                {area.nombre}
                            </p>

                            {area.codigo && (
                                <span className="text-xs font-mono text-text-muted bg-surface-muted px-1.5 py-0.5 rounded flex-shrink-0">
                                    {area.codigo}
                                </span>
                            )}

                            {nivel === 0 && tieneHijos && (
                                <span className="text-xs text-brand-primary bg-brand-primary/10 px-1.5 py-0.5 rounded flex-shrink-0">
                                    {hijos.length} sub{hijos.length === 1 ? 'área' : 'áreas'}
                                </span>
                            )}

                            {!area.activo && (
                                <span className="text-xs text-rose-500 bg-rose-500/10 px-1.5 py-0.5 rounded flex-shrink-0">
                                    Inactiva
                                </span>
                            )}
                        </div>

                        <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                            {area.ubicacion && (
                                <span className="text-xs text-text-placeholder flex items-center gap-1">
                                    <MapPin className="h-3 w-3" />{area.ubicacion}
                                </span>
                            )}
                            <span className="text-xs text-text-placeholder flex items-center gap-1">
                                <Users className="h-3 w-3" />{area._count.usuarios} usuario{area._count.usuarios !== 1 ? 's' : ''}
                            </span>
                            <span className="text-xs text-text-placeholder flex items-center gap-1">
                                <Monitor className="h-3 w-3" />{area._count.activos} activo{area._count.activos !== 1 ? 's' : ''}
                            </span>
                            <span className="text-xs text-text-placeholder flex items-center gap-1">
                                <Ticket className="h-3 w-3" />{area._count.tickets} ticket{area._count.tickets !== 1 ? 's' : ''}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-2 flex-shrink-0 ml-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                        onClick={() => onEditar(area)}
                        className="p-1.5 text-text-muted hover:text-brand-primary hover:bg-brand-primary/10 rounded-md transition-colors"
                        title="Editar área"
                    >
                        <Pencil className="h-4 w-4" />
                    </button>
                    <button
                        onClick={() => onToggleEstado(area)}
                        disabled={isMutating}
                        className={`p-1.5 rounded-md transition-colors disabled:opacity-40 ${area.activo
                            ? 'text-text-muted hover:text-rose-500 hover:bg-rose-500/10'
                            : 'text-text-muted hover:text-emerald-600 hover:bg-emerald-500/10'
                            }`}
                        title={area.activo ? 'Desactivar área' : 'Activar área'}
                    >
                        {area.activo ? <XCircle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                    </button>
                </div>
            </div>

            {hijos.map((hijo) => (
                <NodoArea
                    key={hijo.id}
                    area={hijo}
                    nivel={nivel + 1}
                    hijosPorPadre={hijosPorPadre}
                    onEditar={onEditar}
                    onToggleEstado={onToggleEstado}
                    isMutating={isMutating}
                />
            ))}
        </>
    );
};

const TabCategoriasActivo = () => {
    const { data: categorias = [], isLoading, isError } = useCategoriasActivo();
    const crear = useCrearCategoriaActivo();
    const actualizar = useActualizarCategoriaActivo();
    const cambiarEstado = useCambiarEstadoCategoriaActivo();

    const [modalAbierto, setModalAbierto] = useState(false);
    const [catEditar, setCatEditar] = useState<CategoriaActivo | null>(null);

    const [catConfirmar, setCatConfirmar] = useState<CategoriaActivo | null>(null);

    const cerrar = () => { setModalAbierto(false); setCatEditar(null); };

    const handleSubmit = (data: { nombre: string; descripcion?: string }) => {
        if (catEditar) {
            actualizar.mutate(
                { id: catEditar.id, data },
                {
                    onSuccess: () => { toast.success('Categoría actualizada', { description: data.nombre }); cerrar(); },
                });
        } else {
            crear.mutate(data, {
                onSuccess: () => { toast.success('Categoría creada', { description: data.nombre }); cerrar(); },
            });
        }
    };

    return (
        <TabContainer
            titulo="Categorías de activos TIC"
            descripcion="Clasifica los equipos del inventario"
            onNuevo={() => { setCatEditar(null); setModalAbierto(true); }}
            labelNuevo="Nueva categoría"
            isLoading={isLoading}
            isError={isError}
        >
            {categorias.length === 0 ? (
                <EmptyState mensaje="No hay categorías registradas" />
            ) : (
                <div className="divide-y divide-ui-divider">
                    {categorias.map((cat) => (
                        <FilaCategoria
                            key={cat.id}
                            nombre={cat.nombre}
                            descripcion={cat.descripcion}
                            activo={cat.activo}
                            badge={`${cat._count.activos} activos`}
                            onEditar={() => { setCatEditar(cat); setModalAbierto(true); }}
                            // onToggleEstado={() => cambiarEstado.mutate(
                            //     { id: cat.id, activo: !cat.activo },
                            //     { onSuccess: () => toast.success(`Categoría ${!cat.activo ? 'activada' : 'desactivada'}`, { description: cat.nombre }) }
                            // )}
                            onToggleEstado={() => setCatConfirmar(cat)}
                            isMutating={cambiarEstado.isPending}
                        />
                    ))}
                </div>
            )}

            {/* <CategoriaFormModal
                isOpen={modalAbierto}
                onClose={cerrar}
                variante="activo"
                categoriaEditar={catEditar}
                onSubmit={handleSubmit}
                isPending={crear.isPending || actualizar.isPending}
            /> */}
            <CategoriaFormModal
                key={modalAbierto ? (catEditar?.id ?? 'nueva') : 'cerrada'}
                isOpen={modalAbierto}
                onClose={cerrar}
                variante="activo"
                categoriaEditar={catEditar}
                onSubmit={handleSubmit}
                isPending={crear.isPending || actualizar.isPending}
            />

            <ConfirmActionModal
                isOpen={!!catConfirmar}
                onClose={() => setCatConfirmar(null)}
                onConfirm={() => {
                    if (!catConfirmar) return;
                    cambiarEstado.mutate(
                        { id: catConfirmar.id, activo: !catConfirmar.activo },
                        {
                            onSuccess: () => {
                                toast.success(`Categoría ${!catConfirmar.activo ? 'activada' : 'desactivada'}`, { description: catConfirmar.nombre });
                                setCatConfirmar(null);
                            },
                        }
                    );
                }}
                titulo={catConfirmar?.activo ? 'Desactivar categoría' : 'Activar categoría'}
                mensaje={
                    catConfirmar?.activo
                        ? `¿Desactivar "${catConfirmar?.nombre}"? Dejará de estar disponible para clasificar nuevos activos, pero los existentes no se verán afectados.`
                        : `¿Activar "${catConfirmar?.nombre}" nuevamente?`
                }
                isPending={cambiarEstado.isPending}
                variante={catConfirmar?.activo ? 'danger' : 'default'}
                labelConfirmar={catConfirmar?.activo ? 'Desactivar' : 'Activar'}
            />

        </TabContainer>
    );
};

const TabCategoriasProblema = () => {
    const { data: categorias = [], isLoading, isError } = useCategoriasProblema();
    const crear = useCrearCategoriaProblema();
    const actualizar = useActualizarCategoriaProblema();
    const cambiarEstado = useCambiarEstadoCategoriaProblema();

    const [modalAbierto, setModalAbierto] = useState(false);
    const [catEditar, setCatEditar] = useState<CategoriaProblema | null>(null);

    const [catConfirmar, setCatConfirmar] = useState<CategoriaProblema | null>(null);

    const cerrar = () => { setModalAbierto(false); setCatEditar(null); };

    const handleSubmit = (data: {
        nombre: string;
        descripcion?: string;
        prioridad_sugerida?: 'BAJA' | 'MEDIA' | 'ALTA' | 'CRITICA';
    }) => {
        if (catEditar) {
            actualizar.mutate(
                { id: catEditar.id, data },
                {
                    onSuccess: () => { toast.success('Categoría actualizada', { description: data.nombre }); cerrar(); },
                });

        } else {
            crear.mutate(data, {
                onSuccess: () => { toast.success('Categoría creada', { description: data.nombre }); cerrar(); },
            });
        }
    };

    const PRIORIDAD_COLOR: Record<string, string> = {
        BAJA: 'bg-emerald-500/10 text-emerald-700',
        MEDIA: 'bg-yellow-500/10 text-yellow-700',
        ALTA: 'bg-orange-500/10 text-orange-700',
        CRITICA: 'bg-rose-500/10 text-rose-700',
    };

    return (
        <TabContainer
            titulo="Categorías de problemas"
            descripcion="Clasifica los tipos de incidencias del Help Desk"
            onNuevo={() => { setCatEditar(null); setModalAbierto(true); }}
            labelNuevo="Nueva categoría"
            isLoading={isLoading}
            isError={isError}
        >
            {categorias.length === 0 ? (
                <EmptyState mensaje="No hay categorías registradas" />
            ) : (
                <div className="divide-y divide-ui-divider">
                    {categorias.map((cat) => (
                        <FilaCategoria
                            key={cat.id}
                            nombre={cat.nombre}
                            descripcion={cat.descripcion}
                            activo={cat.activo}
                            badge={`${cat._count.tickets} tickets`}
                            extraBadge={
                                cat.prioridad_sugerida ? (
                                    <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${PRIORIDAD_COLOR[cat.prioridad_sugerida] ?? ''}`}>
                                        {cat.prioridad_sugerida}
                                    </span>
                                ) : undefined
                            }
                            onEditar={() => { setCatEditar(cat); setModalAbierto(true); }}
                            // onToggleEstado={() => cambiarEstado.mutate(
                            //     { id: cat.id, activo: !cat.activo },
                            //     { onSuccess: () => toast.success(`Categoría ${!cat.activo ? 'activada' : 'desactivada'}`, { description: cat.nombre }) }
                            // )}
                            onToggleEstado={() => setCatConfirmar(cat)}
                            isMutating={cambiarEstado.isPending}
                        />
                    ))}
                </div>
            )}

            {/* <CategoriaFormModal
                isOpen={modalAbierto}
                onClose={cerrar}
                variante="problema"
                categoriaEditar={catEditar}
                onSubmit={handleSubmit}
                isPending={crear.isPending || actualizar.isPending}
            /> */}
            <CategoriaFormModal
                key={modalAbierto ? (catEditar?.id ?? 'nueva') : 'cerrada'}
                isOpen={modalAbierto}
                onClose={cerrar}
                variante="problema"
                categoriaEditar={catEditar}
                onSubmit={handleSubmit}
                isPending={crear.isPending || actualizar.isPending}
            />

            <ConfirmActionModal
                isOpen={!!catConfirmar}
                onClose={() => setCatConfirmar(null)}
                onConfirm={() => {
                    if (!catConfirmar) return;
                    cambiarEstado.mutate(
                        { id: catConfirmar.id, activo: !catConfirmar.activo },
                        {
                            onSuccess: () => {
                                toast.success(`Categoría ${!catConfirmar.activo ? 'activada' : 'desactivada'}`, { description: catConfirmar.nombre });
                                setCatConfirmar(null);
                            },
                        }
                    );
                }}
                titulo={catConfirmar?.activo ? 'Desactivar categoría' : 'Activar categoría'}
                mensaje={
                    catConfirmar?.activo
                        ? `¿Desactivar "${catConfirmar?.nombre}"? Dejará de estar disponible para la creación de nuevos tickets y solicitudes.`
                        : `¿Activar "${catConfirmar?.nombre}" nuevamente?`
                }
                isPending={cambiarEstado.isPending}
                variante={catConfirmar?.activo ? 'danger' : 'default'}
                labelConfirmar={catConfirmar?.activo ? 'Desactivar' : 'Activar'}
            />

        </TabContainer>
    );
};

interface TabContainerProps {
    titulo: string;
    descripcion: string;
    onNuevo: () => void;
    labelNuevo: string;
    isLoading: boolean;
    isError: boolean;
    children: React.ReactNode;
}

const TabContainer = ({ titulo, descripcion, onNuevo, labelNuevo, isLoading, isError, children }: TabContainerProps) => (
    <div className="bg-surface-main rounded-xl border border-ui-border shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-ui-divider">
            <div>
                <h2 className="text-base font-semibold text-text-main">{titulo}</h2>
                <p className="text-xs text-text-muted mt-0.5">{descripcion}</p>
            </div>
            <button
                onClick={onNuevo}
                // className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-white bg-brand-primary rounded-md hover:opacity-90 transition-opacity"

                className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-white 
                bg-brand-primary shadow-sm hover:shadow-glow hover:brightness-105 transition-all duration-300 rounded-md
                transition-opacity"

            >
                <Plus className="h-4 w-4" />
                {labelNuevo}
            </button>
        </div>

        {isLoading ? (
            <div className="flex justify-center items-center h-32">
                <Loader2 className="h-6 w-6 text-brand-primary animate-spin" />
            </div>
        ) : isError ? (
            <div className="flex items-center justify-center h-32 gap-2 text-rose-500">
                <AlertCircle className="h-5 w-5" />
                <p className="text-sm">Error al cargar los datos</p>
            </div>
        ) : children}
    </div>
);

interface FilaCategoriaProps {
    nombre: string;
    descripcion: string | null;
    activo: boolean;
    badge: string;
    extraBadge?: React.ReactNode;
    onEditar: () => void;
    onToggleEstado: () => void;
    isMutating: boolean;
}

const FilaCategoria = ({ nombre, descripcion, activo, badge, extraBadge, onEditar, onToggleEstado, isMutating }: FilaCategoriaProps) => (
    <div className={`flex items-center justify-between px-5 py-3.5 hover:bg-surface-rowHover transition-colors ${!activo ? 'opacity-50' : ''}`}>
        <div className="min-w-0">
            <div className="flex items-center gap-2">
                <p className="text-sm font-medium text-text-main">{nombre}</p>
                {extraBadge}
                <span className="text-xs text-text-muted bg-surface-muted px-1.5 py-0.5 rounded">{badge}</span>
                {!activo && (
                    <span className="text-xs text-rose-500 bg-rose-500/10 px-1.5 py-0.5 rounded">Inactiva</span>
                )}
            </div>
            {descripcion && <p className="text-xs text-text-placeholder mt-0.5 truncate">{descripcion}</p>}
        </div>

        <div className="flex items-center gap-2 flex-shrink-0 ml-4">
            <button
                onClick={onEditar}
                className="p-1.5 text-text-muted hover:text-brand-primary hover:bg-brand-primary/10 rounded-md transition-colors"
                title="Editar"
            >
                <Pencil className="h-4 w-4" />
            </button>
            <button
                onClick={onToggleEstado}
                disabled={isMutating}
                className={`p-1.5 rounded-md transition-colors disabled:opacity-40 ${activo
                    ? 'text-text-muted hover:text-rose-500 hover:bg-rose-500/10'
                    : 'text-text-muted hover:text-emerald-600 hover:bg-emerald-500/10'
                    }`}
                title={activo ? 'Desactivar' : 'Activar'}
            >
                {activo ? <XCircle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
            </button>
        </div>
    </div>
);

const EmptyState = ({ mensaje }: { mensaje: string }) => (
    <div className="px-5 py-10 text-center text-sm text-text-placeholder">{mensaje}</div>
);