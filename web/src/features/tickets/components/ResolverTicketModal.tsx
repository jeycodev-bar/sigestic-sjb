// // web/src/features/tickets/components/ResolverTicketModal.tsx
// import { useForm } from 'react-hook-form';
// import { zodResolver } from '@hookform/resolvers/zod';
// import { z } from 'zod';
// import { Loader2, X, CheckCircle2, Clock } from 'lucide-react';
// import { toast } from 'sonner';
// import { useResolverTicket } from '../hooks/useTickets';

// // El schema ya no incluye tiempo_atencion_min — se calcula en el backend
// const resolverSchema = z.object({
//     solucion_aplicada: z
//         .string()
//         .min(10, 'Detalla la solución (mínimo 10 caracteres)')
//         .max(2000, 'Máximo 2000 caracteres'),
// });

// type ResolverFormInputs = z.infer<typeof resolverSchema>;

// interface Props {
//     isOpen: boolean;
//     onClose: () => void;
//     ticketId: string;
// }

// export const ResolverTicketModal = ({ isOpen, onClose, ticketId }: Props) => {
//     const resolverTicket = useResolverTicket();

//     const {
//         register,
//         handleSubmit,
//         formState: { errors },
//         reset,
//     } = useForm<ResolverFormInputs>({
//         resolver: zodResolver(resolverSchema),
//     });

//     if (!isOpen) return null;

//     const onSubmit = (data: ResolverFormInputs) => {
//         resolverTicket.mutate(
//             {
//                 id: ticketId,
//                 solucion_aplicada: data.solucion_aplicada,
//                 // tiempo_atencion_min ya no se envía — el backend lo calcula
//             },
//             {
//                 onSuccess: () => {
//                     toast.success('Ticket resuelto');
//                     reset();
//                     onClose();
//                 },
//             }
//         );
//     };

//     return (
//         <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
//             <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden">

//                 {/* Header */}
//                 <div className="flex justify-between items-center p-5 border-b">
//                     <div className="flex items-center gap-2">
//                         <CheckCircle2 className="h-5 w-5 text-green-600" />
//                         <h3 className="text-lg font-semibold text-gray-900">
//                             Resolver Ticket
//                         </h3>
//                     </div>
//                     <button
//                         type="button"
//                         onClick={onClose}
//                         className="p-1.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 transition-colors"
//                     >
//                         <X className="h-5 w-5" />
//                     </button>
//                 </div>

//                 <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-5">

//                     {/* Aviso informativo sobre el tiempo automático */}
//                     <div className="flex items-start gap-2.5 p-3 bg-blue-50 rounded-lg border border-blue-100">
//                         <Clock className="h-4 w-4 text-blue-600 flex-shrink-0 mt-0.5" />
//                         <p className="text-xs text-blue-700">
//                             El tiempo de atención se calculará automáticamente
//                             descontando los períodos en espera registrados.
//                         </p>
//                     </div>

//                     {/* Solución aplicada */}
//                     <div>
//                         <label className="block text-sm font-medium text-gray-700 mb-1">
//                             Solución aplicada{' '}
//                             <span className="text-red-500">*</span>
//                         </label>
//                         <textarea
//                             {...register('solucion_aplicada')}
//                             rows={5}
//                             placeholder="Describe detalladamente qué acciones realizaste para solucionar el problema..."
//                             className={`mt-1 block w-full rounded-md border ${errors.solucion_aplicada
//                                 ? 'border-red-500'
//                                 : 'border-gray-300'
//                                 } py-2 px-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none transition-colors`}
//                         />
//                         {errors.solucion_aplicada && (
//                             <p className="mt-1 text-xs text-red-500">
//                                 {errors.solucion_aplicada.message}
//                             </p>
//                         )}
//                     </div>

//                     {/* Footer */}
//                     <div className="flex justify-end gap-3 pt-2 border-t">
//                         <button
//                             type="button"
//                             onClick={onClose}
//                             disabled={resolverTicket.isPending}
//                             className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 transition-colors"
//                         >
//                             Cancelar
//                         </button>
//                         <button
//                             type="submit"
//                             disabled={resolverTicket.isPending}
//                             className="flex items-center px-5 py-2 text-sm font-medium text-white bg-green-600 border border-transparent rounded-md hover:bg-green-700 disabled:opacity-70 transition-colors"
//                         >
//                             {resolverTicket.isPending && (
//                                 <Loader2 className="w-4 h-4 mr-2 animate-spin" />
//                             )}
//                             Confirmar resolución
//                         </button>
//                     </div>
//                 </form>
//             </div>
//         </div>
//     );
// };




// web/src/features/tickets/components/ResolverTicketModal.tsx
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, CheckCircle2, Clock } from 'lucide-react';
import { toast } from 'sonner';
import { useResolverTicket } from '../hooks/useTickets';
import { ModalShell } from '../../../components/ui/ModalShell';
import { CampoTextoConContador } from '../../../components/ui/CampoTextoConContador';
import type { Ticket } from '../../../types';

const MAX_SOLUCION = 2000;

const resolverSchema = z.object({
    solucion_aplicada: z
        .string()
        .min(10, 'Detalla la solución (mínimo 10 caracteres)')
        .max(MAX_SOLUCION, `Máximo ${MAX_SOLUCION} caracteres`),
});

type ResolverFormInputs = z.infer<typeof resolverSchema>;

interface Props {
    isOpen: boolean;
    onClose: () => void;
    ticket: Ticket | null;
}

export const ResolverTicketModal = ({ isOpen, onClose, ticket }: Props) => {
    const resolverTicket = useResolverTicket();

    const { register, handleSubmit, control, formState: { errors }, reset } =
        useForm<ResolverFormInputs>({ resolver: zodResolver(resolverSchema) });

    const solucionActual = useWatch({ control, name: 'solucion_aplicada' }) ?? '';

    const handleClose = () => { reset(); onClose(); };

    if (!ticket) return null;

    const onSubmit = (data: ResolverFormInputs) => {
        resolverTicket.mutate(
            { id: ticket.id, solucion_aplicada: data.solucion_aplicada },
            {
                onSuccess: () => {
                    toast.success('Ticket resuelto', { description: ticket.numero_ticket });
                    handleClose();
                },
            }
        );
    };

    return (
        <ModalShell isOpen={isOpen} onClose={handleClose} titulo="Resolver Ticket" icono={CheckCircle2} maxWidth="max-w-lg">
            <div className="p-5 space-y-5">
                {/* Contexto del ticket — visible durante toda la resolución para que
                    el técnico no pierda de vista cuál incidencia está atendiendo */}
                <div className="p-3 bg-surface-muted rounded-lg border border-ui-divider">
                    <p className="text-xs font-mono text-brand-primary mb-1">{ticket.numero_ticket}</p>
                    <p className="text-sm font-semibold text-text-main">{ticket.titulo}</p>
                    <p className="text-xs text-text-muted mt-1.5 line-clamp-3 whitespace-pre-wrap">
                        {ticket.descripcion}
                    </p>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                    <div className="flex items-start gap-2.5 p-3 bg-blue-500/5 rounded-lg border border-blue-500/20">
                        <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
                        <p className="text-xs text-blue-700 dark:text-blue-400">
                            El tiempo de atención se calculará automáticamente descontando los períodos en espera registrados.
                        </p>
                    </div>

                    <CampoTextoConContador
                        id="solucion_aplicada"
                        label="Solución aplicada"
                        requerido
                        maxLength={MAX_SOLUCION}
                        valorActual={solucionActual}
                        error={errors.solucion_aplicada?.message}
                        rows={5}
                        placeholder="Describe detalladamente qué acciones realizaste para solucionar el problema..."
                        registration={register('solucion_aplicada')}
                    />

                    <div className="flex justify-end gap-3 pt-2 border-t border-ui-divider">
                        <button
                            type="button"
                            onClick={handleClose}
                            disabled={resolverTicket.isPending}
                            className="px-4 py-2 text-sm font-medium text-text-main bg-surface-main border border-ui-border rounded-md hover:bg-surface-hover disabled:opacity-50 transition-colors"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={resolverTicket.isPending}
                            className="flex items-center px-5 py-2 text-sm font-medium text-white bg-emerald-600 rounded-md shadow-sm hover:brightness-110 transition-all duration-300 disabled:opacity-70"
                        >
                            {resolverTicket.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                            Confirmar resolución
                        </button>
                    </div>
                </form>
            </div>
        </ModalShell>
    );
};