// web/src/components/ui/FormActions.tsx
import { Loader2 } from 'lucide-react';

interface Props {
    submitLabel: string;
    pendingLabel?: string;
    isPending: boolean;
    onCancel?: (() => void) | undefined;
    cancelLabel?: string;
}

export const FormActions = ({
    submitLabel,
    pendingLabel = submitLabel,
    isPending,
    onCancel,
    cancelLabel = 'Cancelar',
}: Props) => (
    <div className="flex justify-end gap-3 pt-2 border-t border-ui-divider">
        {onCancel && (
            <button
                type="button"
                onClick={onCancel}
                disabled={isPending}
                className="rounded-md border border-ui-border bg-surface-main px-4 py-2 text-sm font-medium text-text-main transition-colors hover:bg-surface-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-main disabled:opacity-50"
            >
                {cancelLabel}
            </button>
        )}
        <button
            type="submit"
            disabled={isPending}
            className="flex items-center gap-2 rounded-md bg-brand-primary px-5 py-2 text-sm font-medium text-white shadow-sm transition-all duration-300 hover:shadow-glow hover:brightness-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-main disabled:opacity-70"
        >
            {isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden />}
            {isPending ? pendingLabel : submitLabel}
        </button>
    </div>
);