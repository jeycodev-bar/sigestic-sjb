// web/src/features/configuracion/ConfiguracionPage.tsx
import { useState } from 'react';
import {
    Settings, MapPin, Monitor, Tag,
    Plus, Pencil, CheckCircle2, XCircle,
    Loader2, AlertCircle, Users, Ticket,
    // ChevronRight,
} from 'lucide-react';
import {
    useAreas,
    useCambiarEstadoArea,
    useCategoriasActivo,
    useCambiarEstadoCategoriaActivo,
    useCrearCategoriaActivo,
    useActualizarCategoriaActivo,
    useCategoriasProblema,
    useCambiarEstadoCategoriaProblema,
    useCrearCategoriaProblema,
    useActualizarCategoriaProblema,
} from './hooks/useConfiguracion';
import { AreaFormModal } from './components/AreaFormModal';
import { CategoriaFormModal } from './components/CategoriaFormModal';
import type { Area, CategoriaActivo, CategoriaProblema } from './api/configuracion.api';

// ── Tipos locales ─────────────────────────────────────────────────────────────
type Tab = 'areas' | 'categorias-activo' | 'categorias-problema';

// ── Constantes ────────────────────────────────────────────────────────────────
const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: 'areas', label: 'Áreas', icon: MapPin },
    { id: 'categorias-activo', label: 'Categorías de activos', icon: Monitor },
    { id: 'categorias-problema', label: 'Categorías de problemas', icon: Tag },
];

// ── Componente principal ──────────────────────────────────────────────────────
export const ConfiguracionPage = () => {
    const [tabActiva, setTabActiva] = useState<Tab>('areas');

    return (
        <div className="space-y-6">
            {/* Encabezado */}
            <div>
                <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                    <Settings className="h-6 w-6 text-blue-600" />
                    Configuración del sistema
                </h1>
                <p className="text-sm text-gray-500 mt-0.5">
                    Gestiona los catálogos maestros del sistema
                </p>
            </div>

            {/* Tabs */}
            <div className="border-b border-gray-200">
                <nav className="flex gap-1" aria-label="Tabs de configuración">
                    {TABS.map(({ id, label, icon: Icon }) => (
                        <button
                            key={id}
                            onClick={() => setTabActiva(id)}
                            className={`
                                flex items-center gap-2 px-4 py-3 text-sm font-medium
                                border-b-2 transition-colors whitespace-nowrap
                                ${tabActiva === id
                                    ? 'border-blue-600 text-blue-600'
                                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                }
                            `}
                        >
                            <Icon className="h-4 w-4" />
                            {label}
                        </button>
                    ))}
                </nav>
            </div>

            {/* Contenido del tab activo */}
            {tabActiva === 'areas' && <TabAreas />}
            {tabActiva === 'categorias-activo' && <TabCategoriasActivo />}
            {tabActiva === 'categorias-problema' && <TabCategoriasProblema />}
        </div>
    );
};

// ── Tab: Áreas ────────────────────────────────────────────────────────────────
const TabAreas = () => {
    const { data: areas = [], isLoading, isError } = useAreas();
    const cambiarEstado = useCambiarEstadoArea();

    const [modalAbierto, setModalAbierto] = useState(false);
    const [areaEditar, setAreaEditar] = useState<Area | null>(null);

    const abrirCrear = () => { setAreaEditar(null); setModalAbierto(true); };
    const abrirEditar = (area: Area) => { setAreaEditar(area); setModalAbierto(true); };
    const cerrar = () => { setModalAbierto(false); setAreaEditar(null); };

    // Construimos un mapa id → hijos para navegar el árbol eficientemente
    // O(n) en construcción, O(1) en lookup — correcto para cualquier profundidad
    const hijosPorPadre = new Map<string, Area[]>();
    const areasRaiz: Area[] = [];

    for (const area of areas) {
        if (!area.area_padre) {
            areasRaiz.push(area);
        } else {
            const padreId = area.area_padre.id;
            if (!hijosPorPadre.has(padreId)) {
                hijosPorPadre.set(padreId, []);
            }
            hijosPorPadre.get(padreId)!.push(area);
        }
    }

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
                <div className="divide-y divide-gray-100">
                    {areasRaiz.map((area) => (
                        <NodoArea
                            key={area.id}
                            area={area}
                            nivel={0}
                            hijosPorPadre={hijosPorPadre}
                            onEditar={abrirEditar}
                            onToggleEstado={(area) =>
                                cambiarEstado.mutate({
                                    id: area.id, activo: !area.activo,
                                })
                            }
                            isMutating={cambiarEstado.isPending}
                        />
                    ))}
                </div>
            )}

            <AreaFormModal
                isOpen={modalAbierto}
                onClose={cerrar}
                areaEditar={areaEditar}
            />
        </TabContainer>
    );
};

// ── Nodo de área con jerarquía visual ─────────────────────────────────────────
// ── Componente recursivo: nodo del árbol de áreas ─────────────────────────────
// Se llama a sí mismo para renderizar hijos de cualquier profundidad.
// nivel 0 = raíz, nivel 1 = hijo, nivel 2 = nieto, nivel 3 = bisnieto
// El indentado visual crece 20px por nivel con un máximo razonable de 4 niveles.

interface NodoAreaProps {
    area: Area;
    nivel: number;
    hijosPorPadre: Map<string, Area[]>;
    onEditar: (area: Area) => void;
    onToggleEstado: (area: Area) => void;
    isMutating: boolean;
}

const NodoArea = ({
    area,
    nivel,
    hijosPorPadre,
    onEditar,
    onToggleEstado,
    isMutating,
}: NodoAreaProps) => {
    const hijos = hijosPorPadre.get(area.id) ?? [];
    const tieneHijos = hijos.length > 0;

    // Indentado progresivo: 20px base + 20px por nivel
    // El conector visual cambia según la profundidad para que sea legible
    const paddingLeft = 20 + nivel * 20;

    return (
        <>
            {/* Fila del área actual */}
            <div
                className={`
                    flex items-center justify-between py-3 pr-5 hover:bg-gray-50
                    transition-colors group
                    ${!area.activo ? 'opacity-50' : ''}
                    ${nivel > 0 ? 'border-l-2 border-gray-100 ml-5' : ''}
                `}
                style={{ paddingLeft: `${paddingLeft}px` }}
            >
                <div className="flex items-center gap-2 min-w-0">
                    {/* Conector visual jerárquico */}
                    {nivel === 1 && (
                        <span className="text-gray-300 flex-shrink-0 font-mono text-xs select-none">
                            └─
                        </span>
                    )}
                    {nivel === 2 && (
                        <span className="text-gray-300 flex-shrink-0 font-mono text-xs select-none">
                            └──
                        </span>
                    )}
                    {nivel >= 3 && (
                        <span className="text-gray-300 flex-shrink-0 font-mono text-xs select-none">
                            └───
                        </span>
                    )}

                    <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <p className={`
                                text-sm font-medium text-gray-900 truncate
                                ${nivel === 0 ? 'font-semibold' : ''}
                            `}>
                                {area.nombre}
                            </p>

                            {area.codigo && (
                                <span className="text-xs font-mono text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded flex-shrink-0">
                                    {area.codigo}
                                </span>
                            )}

                            {/* Indicador de nivel para contexto */}
                            {nivel === 0 && tieneHijos && (
                                <span className="text-xs text-blue-500 bg-blue-50 px-1.5 py-0.5 rounded flex-shrink-0">
                                    {hijos.length} sub{hijos.length === 1 ? 'área' : 'áreas'}
                                </span>
                            )}

                            {!area.activo && (
                                <span className="text-xs text-red-500 bg-red-50 px-1.5 py-0.5 rounded flex-shrink-0">
                                    Inactiva
                                </span>
                            )}
                        </div>

                        {/* Metadatos de la fila */}
                        <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                            {area.ubicacion && (
                                <span className="text-xs text-gray-400 flex items-center gap-1">
                                    <MapPin className="h-3 w-3" />
                                    {area.ubicacion}
                                </span>
                            )}
                            <span className="text-xs text-gray-400 flex items-center gap-1">
                                <Users className="h-3 w-3" />
                                {area._count.usuarios} usuario{area._count.usuarios !== 1 ? 's' : ''}
                            </span>
                            <span className="text-xs text-gray-400 flex items-center gap-1">
                                <Monitor className="h-3 w-3" />
                                {area._count.activos} activo{area._count.activos !== 1 ? 's' : ''}
                            </span>
                            <span className="text-xs text-gray-400 flex items-center gap-1">
                                <Ticket className="h-3 w-3" />
                                {area._count.tickets} ticket{area._count.tickets !== 1 ? 's' : ''}
                            </span>
                        </div>
                    </div>
                </div>

                {/* Acciones */}
                <div className="flex items-center gap-2 flex-shrink-0 ml-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                        onClick={() => onEditar(area)}
                        className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                        title="Editar área"
                    >
                        <Pencil className="h-4 w-4" />
                    </button>
                    <button
                        onClick={() => onToggleEstado(area)}
                        disabled={isMutating}
                        className={`
                            p-1.5 rounded-md transition-colors disabled:opacity-40
                            ${area.activo
                                ? 'text-gray-400 hover:text-red-500 hover:bg-red-50'
                                : 'text-gray-400 hover:text-green-600 hover:bg-green-50'
                            }
                        `}
                        title={area.activo ? 'Desactivar área' : 'Activar área'}
                    >
                        {area.activo
                            ? <XCircle className="h-4 w-4" />
                            : <CheckCircle2 className="h-4 w-4" />
                        }
                    </button>
                </div>
            </div>

            {/* Hijos — llamada recursiva para cualquier profundidad */}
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

// ── Tab: Categorías de activos ────────────────────────────────────────────────
const TabCategoriasActivo = () => {
    const { data: categorias = [], isLoading, isError } = useCategoriasActivo();
    const crear = useCrearCategoriaActivo();
    const actualizar = useActualizarCategoriaActivo();
    const cambiarEstado = useCambiarEstadoCategoriaActivo();

    const [modalAbierto, setModalAbierto] = useState(false);
    const [catEditar, setCatEditar] = useState<CategoriaActivo | null>(null);

    const cerrar = () => { setModalAbierto(false); setCatEditar(null); };

    const handleSubmit = (data: { nombre: string; descripcion?: string }) => {
        if (catEditar) {
            actualizar.mutate(
                { id: catEditar.id, data },
                { onSuccess: cerrar }
            );
        } else {
            crear.mutate(data, { onSuccess: cerrar });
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
                <div className="divide-y divide-gray-100">
                    {categorias.map((cat) => (
                        <FilaCategoria
                            key={cat.id}
                            nombre={cat.nombre}
                            descripcion={cat.descripcion}
                            activo={cat.activo}
                            badge={`${cat._count.activos} activos`}
                            onEditar={() => {
                                setCatEditar(cat);
                                setModalAbierto(true);
                            }}
                            onToggleEstado={() =>
                                cambiarEstado.mutate({
                                    id: cat.id, activo: !cat.activo,
                                })
                            }
                            isMutating={cambiarEstado.isPending}
                        />
                    ))}
                </div>
            )}

            <CategoriaFormModal
                isOpen={modalAbierto}
                onClose={cerrar}
                variante="activo"
                categoriaEditar={catEditar}
                onSubmit={handleSubmit}
                isPending={crear.isPending || actualizar.isPending}
            />
        </TabContainer>
    );
};

// ── Tab: Categorías de problemas ──────────────────────────────────────────────
const TabCategoriasProblema = () => {
    const { data: categorias = [], isLoading, isError } = useCategoriasProblema();
    const crear = useCrearCategoriaProblema();
    const actualizar = useActualizarCategoriaProblema();
    const cambiarEstado = useCambiarEstadoCategoriaProblema();

    const [modalAbierto, setModalAbierto] = useState(false);
    const [catEditar, setCatEditar] = useState<CategoriaProblema | null>(null);

    const cerrar = () => { setModalAbierto(false); setCatEditar(null); };

    const handleSubmit = (data: {
        nombre: string;
        descripcion?: string;
        prioridad_sugerida?: 'BAJA' | 'MEDIA' | 'ALTA' | 'CRITICA';
    }) => {
        if (catEditar) {
            actualizar.mutate(
                { id: catEditar.id, data },
                { onSuccess: cerrar }
            );
        } else {
            crear.mutate(data, { onSuccess: cerrar });
        }
    };

    const PRIORIDAD_COLOR: Record<string, string> = {
        BAJA: 'bg-green-50  text-green-700',
        MEDIA: 'bg-yellow-50 text-yellow-700',
        ALTA: 'bg-orange-50 text-orange-700',
        CRITICA: 'bg-red-50    text-red-700',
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
                <div className="divide-y divide-gray-100">
                    {categorias.map((cat) => (
                        <FilaCategoria
                            key={cat.id}
                            nombre={cat.nombre}
                            descripcion={cat.descripcion}
                            activo={cat.activo}
                            badge={`${cat._count.tickets} tickets`}
                            extraBadge={
                                cat.prioridad_sugerida
                                    ? (
                                        <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${PRIORIDAD_COLOR[cat.prioridad_sugerida] ?? ''}`}>
                                            {cat.prioridad_sugerida}
                                        </span>
                                    )
                                    : undefined
                            }
                            onEditar={() => {
                                setCatEditar(cat);
                                setModalAbierto(true);
                            }}
                            onToggleEstado={() =>
                                cambiarEstado.mutate({
                                    id: cat.id, activo: !cat.activo,
                                })
                            }
                            isMutating={cambiarEstado.isPending}
                        />
                    ))}
                </div>
            )}

            <CategoriaFormModal
                isOpen={modalAbierto}
                onClose={cerrar}
                variante="problema"
                categoriaEditar={catEditar}
                onSubmit={handleSubmit}
                isPending={crear.isPending || actualizar.isPending}
            />
        </TabContainer>
    );
};

// ── Subcomponentes compartidos ────────────────────────────────────────────────

interface TabContainerProps {
    titulo: string;
    descripcion: string;
    onNuevo: () => void;
    labelNuevo: string;
    isLoading: boolean;
    isError: boolean;
    children: React.ReactNode;
}

const TabContainer = ({
    titulo, descripcion, onNuevo, labelNuevo,
    isLoading, isError, children,
}: TabContainerProps) => (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <div>
                <h2 className="text-base font-semibold text-gray-900">{titulo}</h2>
                <p className="text-xs text-gray-500 mt-0.5">{descripcion}</p>
            </div>
            <button
                onClick={onNuevo}
                className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-white bg-primary rounded-md hover:bg-blue-700 transition-colors"
            >
                <Plus className="h-4 w-4" />
                {labelNuevo}
            </button>
        </div>

        {isLoading ? (
            <div className="flex justify-center items-center h-32">
                <Loader2 className="h-6 w-6 text-blue-600 animate-spin" />
            </div>
        ) : isError ? (
            <div className="flex items-center justify-center h-32 gap-2 text-red-500">
                <AlertCircle className="h-5 w-5" />
                <p className="text-sm">Error al cargar los datos</p>
            </div>
        ) : (
            children
        )}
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

const FilaCategoria = ({
    nombre, descripcion, activo, badge, extraBadge,
    onEditar, onToggleEstado, isMutating,
}: FilaCategoriaProps) => (
    <div className={`flex items-center justify-between px-5 py-3.5 hover:bg-gray-50 transition-colors ${!activo ? 'opacity-50' : ''}`}>
        <div className="min-w-0">
            <div className="flex items-center gap-2">
                <p className="text-sm font-medium text-gray-900">{nombre}</p>
                {extraBadge}
                <span className="text-xs text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded">
                    {badge}
                </span>
                {!activo && (
                    <span className="text-xs text-red-500 bg-red-50 px-1.5 py-0.5 rounded">
                        Inactiva
                    </span>
                )}
            </div>
            {descripcion && (
                <p className="text-xs text-gray-400 mt-0.5 truncate">{descripcion}</p>
            )}
        </div>

        <div className="flex items-center gap-2 flex-shrink-0 ml-4">
            <button
                onClick={onEditar}
                className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                title="Editar"
            >
                <Pencil className="h-4 w-4" />
            </button>
            <button
                onClick={onToggleEstado}
                disabled={isMutating}
                className={`p-1.5 rounded-md transition-colors disabled:opacity-40 ${activo
                    ? 'text-gray-400 hover:text-red-500 hover:bg-red-50'
                    : 'text-gray-400 hover:text-green-600 hover:bg-green-50'
                    }`}
                title={activo ? 'Desactivar' : 'Activar'}
            >
                {activo
                    ? <XCircle className="h-4 w-4" />
                    : <CheckCircle2 className="h-4 w-4" />
                }
            </button>
        </div>
    </div>
);

const EmptyState = ({ mensaje }: { mensaje: string }) => (
    <div className="px-5 py-10 text-center text-sm text-gray-400">{mensaje}</div>
);