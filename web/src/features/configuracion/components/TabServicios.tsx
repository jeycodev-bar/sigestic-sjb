import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Pencil, Plus, Wrench, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import type { GuardarServicioDTO, ServicioAdmin } from '@sigetic/contratos';
import { Badge, Button, EmptyState, ErrorState, LoadingState } from '../../../components/ui';
import { ConfirmActionModal } from '../../../components/ui/ConfirmActionModal';
import { ServiciosAPI } from '../api/servicios.api';
import { ServicioFormModal } from './ServicioFormModal';

export const TabServicios = () => {
    const qc = useQueryClient();
    const { data: servicios = [], isLoading, isError } = useQuery({
        queryKey: ['config-servicios'],
        queryFn: ServiciosAPI.listar,
    });
    // undefined = cerrado, null = nuevo
    const [editando, setEditando] = useState<ServicioAdmin | null | undefined>(undefined);
    const [confirmar, setConfirmar] = useState<ServicioAdmin | null>(null);

    const refrescar = () => {
        void qc.invalidateQueries({ queryKey: ['config-servicios'] });
        void qc.invalidateQueries({ queryKey: ['catalogo-servicios'] });
    };
    const guardar = useMutation({
        mutationFn: (datos: GuardarServicioDTO) =>
            editando ? ServiciosAPI.actualizar(editando.id, datos) : ServiciosAPI.crear(datos),
        onSuccess: (s) => { refrescar(); toast.success('Servicio guardado', { description: s.nombre }); setEditando(undefined); },
    });
    const cambiarEstado = useMutation({
        mutationFn: (s: ServicioAdmin) => ServiciosAPI.cambiarEstado(s.id, !s.activo),
        onSuccess: (s) => { refrescar(); toast.success(s.activo ? 'Servicio activado' : 'Servicio desactivado'); setConfirmar(null); },
    });

    return (
        <div className="bg-surface-main rounded-xl border border-ui-border shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-ui-divider">
                <div>
                    <h2 className="text-base font-semibold text-text-main">Catálogo de servicios</h2>
                    <p className="text-xs text-text-muted mt-0.5">Lo que se puede pedir mediante una solicitud</p>
                </div>
                <Button size="md" icon={Plus} onClick={() => { setEditando(null); }}>Nuevo servicio</Button>
            </div>

            {isLoading ? (
                <LoadingState heightClassName="h-32" />
            ) : isError ? (
                <ErrorState heightClassName="h-32" title="Error al cargar los datos" message="Verifica tu conexión e intenta nuevamente." />
            ) : servicios.length === 0 ? (
                <EmptyState icon={Wrench} title="No hay servicios registrados" />
            ) : (
                <div className="divide-y divide-ui-divider">
                    {servicios.map((s) => (
                        <div key={s.id} className={`flex items-center justify-between gap-4 px-5 py-3.5 ${s.activo ? '' : 'opacity-50'}`}>
                            <div className="min-w-0">
                                <p className="text-sm font-medium text-text-main">{s.nombre}</p>
                                <div className="flex flex-wrap items-center gap-2 mt-1">
                                    <Badge tone="neutral">{s.categoria.nombre}</Badge>
                                    <Badge tone="neutral">{s.prioridad}</Badge>
                                    <Badge tone="neutral">{`${String(s._count.tickets)} tickets`}</Badge>
                                    {!s.activo && <Badge tone="rose">Inactivo</Badge>}
                                    {!s.categoria.activo && <Badge tone="rose">Categoría inactiva</Badge>}
                                </div>
                                {s.descripcion && <p className="text-xs text-text-placeholder mt-1">{s.descripcion}</p>}
                            </div>
                            <div className="flex gap-2 flex-shrink-0">
                                <Button variant="ghost" tone="neutral" size="icon" icon={Pencil} onClick={() => { setEditando(s); }} title="Editar" aria-label="Editar servicio" />
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    tone={s.activo ? 'rose' : 'emerald'}
                                    icon={s.activo ? XCircle : CheckCircle2}
                                    onClick={() => { setConfirmar(s); }}
                                    title={s.activo ? 'Desactivar' : 'Activar'}
                                    aria-label={s.activo ? 'Desactivar servicio' : 'Activar servicio'}
                                />
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {editando !== undefined && (
                <ServicioFormModal
                    servicio={editando}
                    isPending={guardar.isPending}
                    onClose={() => { setEditando(undefined); }}
                    onSubmit={(datos) => { guardar.mutate(datos); }}
                />
            )}
            <ConfirmActionModal
                isOpen={!!confirmar}
                onClose={() => { setConfirmar(null); }}
                onConfirm={() => { if (confirmar) cambiarEstado.mutate(confirmar); }}
                titulo={confirmar?.activo ? 'Desactivar servicio' : 'Activar servicio'}
                mensaje={confirmar?.activo ? `¿Desactivar "${confirmar.nombre}"? Ya no podrá solicitarse.` : `¿Activar "${confirmar?.nombre ?? ''}"?`}
                isPending={cambiarEstado.isPending}
                variante={confirmar?.activo ? 'danger' : 'default'}
                labelConfirmar={confirmar?.activo ? 'Desactivar' : 'Activar'}
            />
        </div>
    );
};
