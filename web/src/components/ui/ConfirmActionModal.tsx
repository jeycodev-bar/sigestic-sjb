// web/src/components/ui/ConfirmActionModal.tsx
import { Loader2, HelpCircle, AlertTriangle } from 'lucide-react';
import { ModalShell } from './ModalShell';

interface Props {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: () => void;
    titulo?: string;
    mensaje: string;
    isPending: boolean;
    variante?: 'default' | 'danger';
    labelConfirmar?: string;
}

export const ConfirmActionModal = ({
    isOpen,
    onClose,
    onConfirm,
    titulo = 'Confirmar acción',
    mensaje,
    isPending,
    variante = 'default',
    labelConfirmar = 'Confirmar',
}: Props) => (
    <ModalShell
        isOpen={isOpen}
        onClose={onClose}
        titulo={titulo}
        icono={variante === 'danger' ? AlertTriangle : HelpCircle}
        maxWidth="max-w-sm"
    >
        <div className="p-6">
            <p className="text-sm text-text-main mb-6">{mensaje}</p>
            <div className="flex justify-end gap-3">
                <button
                    onClick={onClose}
                    disabled={isPending}
                    className="px-4 py-2 text-sm font-medium text-text-main bg-surface-main border border-ui-border rounded-md hover:bg-surface-hover disabled:opacity-50 transition-colors"
                >
                    Cancelar
                </button>
                <button
                    onClick={onConfirm}
                    disabled={isPending}
                    className={`flex items-center px-5 py-2 text-sm font-medium text-white rounded-md shadow-sm transition-all duration-300 disabled:opacity-70 ${variante === 'danger'
                        ? 'bg-rose-600 hover:brightness-110'
                        : 'bg-brand-primary hover:shadow-glow hover:brightness-105'
                        }`}
                >
                    {isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                    {labelConfirmar}
                </button>
            </div>
        </div>
    </ModalShell>
);