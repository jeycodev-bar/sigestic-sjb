import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Paperclip, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { AdjuntoTicket } from '@sigetic/contratos';
import { ConfirmActionModal } from '../../../components/ui/ConfirmActionModal';
import { formatearFechaHora } from '../../../utils/formato.util';
import { AdjuntosAPI } from '../api/adjuntos.api';

const MAXIMO_BYTES = 5 * 1024 * 1024;

interface Props {
    ticketId: string;
    adjuntos: AdjuntoTicket[];
    usuarioId: string;
    esAdmin: boolean;
    /** Lo decide la API: aquí no se ven todos los archivos. */
    admiteMas: boolean;
    /** Participa en un ticket abierto: puede subir y retirar lo suyo. */
    puedeAportar: boolean;
    /** Personal que gestiona: elige si el archivo es visible para el solicitante. */
    gestiona: boolean;
}

export const AdjuntosTicket = ({ ticketId, adjuntos, usuarioId, esAdmin, admiteMas, puedeAportar, gestiona }: Props) => {
    const qc = useQueryClient();
    const [esPublico, setEsPublico] = useState(false);
    const [porRetirar, setPorRetirar] = useState<AdjuntoTicket | null>(null);
    const refrescar = () => void qc.invalidateQueries({ queryKey: ['tickets'] });

    const subir = useMutation({
        mutationFn: (archivo: File) => AdjuntosAPI.subir(ticketId, archivo, gestiona ? esPublico : true),
        onSuccess: () => { toast.success('Archivo adjuntado'); },
        onSettled: refrescar,
    });
    const retirar = useMutation({
        mutationFn: (id: string) => AdjuntosAPI.retirar(ticketId, id),
        onSuccess: () => { refrescar(); setPorRetirar(null); toast.success('Archivo retirado'); },
    });
    const descargar = useMutation({ mutationFn: (a: AdjuntoTicket) => AdjuntosAPI.descargar(ticketId, a) });

    if (adjuntos.length === 0 && !puedeAportar) return null;

    return (
        <div className="bg-surface-main rounded-xl border border-ui-border shadow-sm p-5">
            <div className="flex items-center gap-2 mb-4">
                <Paperclip className="h-5 w-5 text-text-muted" />
                <h2 className="text-sm font-semibold text-text-main">{`Archivos adjuntos (${String(adjuntos.length)})`}</h2>
            </div>

            <div className="space-y-2">
                {adjuntos.map((adj) => (
                    <div key={adj.id} className="flex flex-wrap items-center justify-between gap-2 p-3 bg-surface-muted rounded-lg border border-ui-divider">
                        <div className="min-w-0">
                            <p className="text-sm font-medium text-text-main break-all">{adj.nombre_archivo}</p>
                            <p className="text-xs text-text-muted">
                                {(adj.tamanio_bytes / 1024).toFixed(1)} KB · {formatearFechaHora(adj.fecha_subida)}
                                {adj.subido_por && ` · ${adj.subido_por.nombre}`}
                                {!adj.es_publico && ' · Interno'}
                            </p>
                        </div>
                        <div className="flex items-center gap-3">
                            <button type="button" onClick={() => { descargar.mutate(adj); }} className="text-xs text-brand-primary hover:underline font-medium">
                                Descargar
                            </button>
                            {(esAdmin || (puedeAportar && adj.subido_por?.id === usuarioId)) && (
                                <button type="button" onClick={() => { setPorRetirar(adj); }} aria-label={`Retirar ${adj.nombre_archivo}`} title="Retirar">
                                    <Trash2 className="h-4 w-4 text-text-muted" />
                                </button>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {puedeAportar && (
                <div className="mt-4 space-y-2">
                    {!admiteMas ? (
                        <p className="text-xs text-text-muted">Este ticket ya no admite más archivos.</p>
                    ) : (
                        <>
                            <input
                                type="file"
                                accept=".jpg,.jpeg,.png,.webp,.pdf"
                                aria-label="Adjuntar archivo"
                                disabled={subir.isPending}
                                className="block w-full text-sm text-text-muted"
                                onChange={(e) => {
                                    const archivo = e.target.files?.[0];
                                    e.target.value = '';
                                    if (!archivo) return;
                                    if (archivo.size > MAXIMO_BYTES) { toast.error('El archivo supera los 5 MB'); return; }
                                    subir.mutate(archivo);
                                }}
                            />
                            <p className="text-xs text-text-muted">JPG, PNG, WebP o PDF, hasta 5 MB.</p>
                            {gestiona && (
                                <label className="flex items-center gap-2 text-sm text-text-muted">
                                    <input type="checkbox" checked={esPublico} onChange={(e) => { setEsPublico(e.target.checked); }} />
                                    Visible para el solicitante
                                </label>
                            )}
                        </>
                    )}
                </div>
            )}

            <ConfirmActionModal
                isOpen={!!porRetirar}
                onClose={() => { setPorRetirar(null); }}
                onConfirm={() => { if (porRetirar) retirar.mutate(porRetirar.id); }}
                titulo="Retirar archivo"
                mensaje={`¿Retirar "${porRetirar?.nombre_archivo ?? ''}"? Dejará de mostrarse y quedará registrado.`}
                isPending={retirar.isPending}
                variante="danger"
                labelConfirmar="Retirar"
            />
        </div>
    );
};
