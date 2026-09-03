// // web/src/features/tickets/components/CambiarEstadoModal.tsx
// import { useState } from 'react';
// import { Loader2, Clock, XCircle } from 'lucide-react';
// import { toast } from 'sonner';
// import { usePonerEnEspera, useCancelarTicket } from '../hooks/useTickets';
// import { ModalShell } from '../../../components/ui/ModalShell';
// import type { Ticket } from '../../../types';

// type Accion = 'espera' | 'cancelar';

// interface Props {
//     isOpen: boolean;
//     onClose: () => void;
//     ticket: Ticket | null;
//     accion: Accion;
// }

// const CONFIG: Record<Accion, { titulo: string; placeholder: string; label: string; icon: typeof Clock; btnClass: string }> = {
//     espera: {
//         titulo: 'Poner en Espera',
//         placeholder: 'Ej: Esperando llegada de repuesto, esperando respuesta del usuario...',
//         label: 'Motivo del bloqueo',
//         icon: Clock,
//         btnClass: 'bg-amber-500 hover:brightness-105',
//     },
//     cancelar: {
//         titulo: 'Cancelar Ticket',
//         placeholder: 'Explica por qué se cancela este ticket...',
//         label: 'Motivo de cancelación',
//         icon: XCircle,
//         btnClass: 'bg-rose-500 hover:brightness-150',
//     },
// };

// export const CambiarEstadoModal = ({ isOpen, onClose, ticket, accion }: Props) => {
//     const [motivo, setMotivo] = useState('');
//     const enEspera = usePonerEnEspera();
//     const cancelar = useCancelarTicket();

//     const mutation = accion === 'espera' ? enEspera : cancelar;
//     const conf = CONFIG[accion];
//     const Icon = conf.icon;

//     // Limpia el borrador al abrir/cerrar — evita que el motivo de un ticket
//     // anterior sobreviva si el componente no se desmonta entre aperturas.
//     // useEffect(() => {
//     //     if (!isOpen) setMotivo('');
//     // }, [isOpen]);

//     const handleClose = () => {
//         setMotivo('');
//         onClose();
//     };

//     if (!ticket) return null;

//     const handleConfirmar = () => {
//         if (!motivo.trim()) return;
//         mutation.mutate({ id: ticket.id, motivo: motivo.trim() },
//             {
//                 onSuccess: () => {
//                     toast.success(accion === 'espera' ? 'Ticket puesto en espera' : 'Ticket cancelado', { description: ticket.numero_ticket });
//                     handleClose();
//                 },
//             }
//         );
//     };

//     return (
//         <ModalShell isOpen={isOpen} onClose={handleClose} titulo={conf.titulo} icono={Icon}>
//             <div className="p-5 space-y-4">
//                 <div className="p-3 bg-surface-muted rounded-lg border border-ui-divider">
//                     <p className="text-xs font-mono text-brand-primary mb-0.5">{ticket.numero_ticket}</p>
//                     <p className="text-sm text-text-main line-clamp-2">{ticket.titulo}</p>
//                 </div>

//                 <div>
//                     <label className="block text-sm font-medium text-text-muted mb-1">
//                         {conf.label} <span className="text-red-500">*</span>
//                     </label>
//                     <textarea
//                         value={motivo}
//                         onChange={(e) => setMotivo(e.target.value)}
//                         rows={3}
//                         placeholder={conf.placeholder}
//                         className="block w-full rounded-md border border-ui-border bg-surface-main text-text-main py-2 px-3 text-sm focus:ring-2 focus:ring-brand-primary resize-none"
//                     />
//                 </div>

//                 <div className="flex justify-end gap-3 pt-2 border-t border-ui-divider">
//                     <button
//                         type="button"
//                         onClick={handleClose}
//                         disabled={mutation.isPending}
//                         className="px-4 py-2 text-sm font-medium text-text-main bg-surface-main border border-ui-border rounded-md hover:bg-surface-hover disabled:opacity-50 transition-colors"
//                     >
//                         Cancelar
//                     </button>
//                     {/* <button
//                         type="button"
//                         onClick={handleConfirmar}
//                         disabled={!motivo.trim() || mutation.isPending}
//                         className={`flex items-center px-5 py-2 text-sm font-medium text-white rounded-md shadow-sm transition-all duration-300 disabled:opacity-70 ${conf.btnClass}`}
//                     >
//                         {mutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
//                         Confirmar
//                     </button> */}
//                     <button
//                         type="button"
//                         onClick={handleConfirmar}
//                         disabled={!motivo.trim() || mutation.isPending}
//                         className={`flex items-center px-5 py-2 text-sm font-medium text-white rounded-md shadow-sm
//                             transition-all duration-300 disabled:opacity-70 cursor-pointer disabled:cursor-not-allowed
//                             ${conf.btnClass}`}
//                     >
//                         {mutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
//                         Confirmar
//                     </button>
//                 </div>
//             </div>
//         </ModalShell>
//     );
// };

// web/src/features/tickets/components/CambiarEstadoModal.tsx
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Clock, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { usePonerEnEspera, useCancelarTicket } from '../hooks/useTickets';
import { ModalShell } from '../../../components/ui/ModalShell';
import { CampoTextoConContador } from '../../../components/ui/CampoTextoConContador';
import type { Ticket } from '../../../types';

const MAX_MOTIVO = 500;

const schema = z.object({
    motivo: z.string().min(1, 'El motivo es obligatorio').max(MAX_MOTIVO, `Máximo ${MAX_MOTIVO} caracteres`),
});

type FormValues = z.infer<typeof schema>;
type Accion = 'espera' | 'cancelar';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    ticket: Ticket | null;
    accion: Accion;
}

const CONFIG: Record<Accion, { titulo: string; placeholder: string; label: string; icon: typeof Clock; btnClass: string }> = {
    espera: {
        titulo: 'Poner en Espera',
        placeholder: 'Ej: Esperando llegada de repuesto, esperando respuesta del usuario...',
        label: 'Motivo del bloqueo',
        icon: Clock,
        btnClass: 'bg-amber-500 hover:brightness-105',
    },
    cancelar: {
        titulo: 'Cancelar Ticket',
        placeholder: 'Explica por qué se cancela este ticket...',
        label: 'Motivo de cancelación',
        icon: XCircle,
        btnClass: 'bg-rose-600 hover:brightness-110',
    },
};

export const CambiarEstadoModal = ({ isOpen, onClose, ticket, accion }: Props) => {
    const enEspera = usePonerEnEspera();
    const cancelar = useCancelarTicket();
    const mutation = accion === 'espera' ? enEspera : cancelar;
    const conf = CONFIG[accion];
    const Icon = conf.icon;

    const { register, handleSubmit, control, formState: { errors }, reset } =
        useForm<FormValues>({ resolver: zodResolver(schema) });

    const motivoActual = useWatch({ control, name: 'motivo' }) ?? '';

    const handleClose = () => { reset(); onClose(); };

    if (!ticket) return null;

    const onSubmit = (data: FormValues) => {
        mutation.mutate(
            { id: ticket.id, motivo: data.motivo.trim() },
            {
                onSuccess: () => {
                    toast.success(accion === 'espera' ? 'Ticket puesto en espera' : 'Ticket cancelado', { description: ticket.numero_ticket });
                    handleClose();
                },
            }
        );
    };

    return (
        <ModalShell isOpen={isOpen} onClose={handleClose} titulo={conf.titulo} icono={Icon}>
            <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-4">
                <div className="p-3 bg-surface-muted rounded-lg border border-ui-divider">
                    <p className="text-xs font-mono text-brand-primary mb-0.5">{ticket.numero_ticket}</p>
                    <p className="text-sm text-text-main line-clamp-2">{ticket.titulo}</p>
                </div>

                <CampoTextoConContador
                    id="motivo"
                    label={conf.label}
                    requerido
                    maxLength={MAX_MOTIVO}
                    valorActual={motivoActual}
                    error={errors.motivo?.message}
                    rows={3}
                    placeholder={conf.placeholder}
                    registration={register('motivo')}
                />

                <div className="flex justify-end gap-3 pt-2 border-t border-ui-divider">
                    <button
                        type="button"
                        onClick={handleClose}
                        disabled={mutation.isPending}
                        className="px-4 py-2 text-sm font-medium text-text-main bg-surface-main border border-ui-border rounded-md hover:bg-surface-hover disabled:opacity-50"
                    >
                        Cancelar
                    </button>
                    <button
                        type="submit"
                        disabled={mutation.isPending}
                        className={`flex items-center px-5 py-2 text-sm font-medium text-white rounded-md shadow-sm transition-all duration-300 disabled:opacity-70 ${conf.btnClass}`}
                    >
                        {mutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                        Confirmar
                    </button>
                </div>
            </form>
        </ModalShell>
    );
};