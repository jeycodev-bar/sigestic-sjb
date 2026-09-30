// web/src/components/ui/StatePanels.tsx
import { Loader2, AlertCircle, Inbox } from 'lucide-react';
import type { ElementType, ReactNode } from 'react';
import { Button } from './Button';

/**
 * Los 6 archivos auditados repetían, carácter por carácter en varios
 * casos, tres bloques: el panel de carga (Loader2 centrado en una caja
 * con borde), el panel de error (AlertCircle + texto en rose) y el
 * estado vacío (Inbox + título + descripción). Se centralizan aquí.
 *
 * Copy: siguiendo la convención de "los errores no se disculpan y
 * nunca son vagos" — cada ErrorState admite un mensaje específico del
 * dominio en vez del genérico "verifica tu conexión" que aparecía en
 * las 5 páginas por igual, sin perder ese texto como default.
 */

interface LoadingStateProps {
    label?: string;
    heightClassName?: string;
}

export const LoadingState = ({ label, heightClassName = 'h-64' }: LoadingStateProps) => (
    <div
        role="status"
        aria-label={label ?? 'Cargando'}
        className={`flex ${heightClassName} flex-col items-center justify-center gap-3 rounded-2xl border border-ui-border bg-surface-main shadow-sm`}
    >
        <Loader2 className="h-7 w-7 animate-spin text-brand-primary" />
        {label && <p className="text-sm font-medium text-text-muted">{label}</p>}
    </div>
);

interface ErrorStateProps {
    title?: string;
    message?: string;
    onRetry?: () => void;
    heightClassName?: string;
}

export const ErrorState = ({
    title = 'Error de conexión',
    message = 'No se pudo cargar la información. Verifica tu conexión e intenta nuevamente.',
    onRetry,
    heightClassName = 'h-48',
}: ErrorStateProps) => (
    <div
        role="alert"
        className={`flex ${heightClassName} flex-col items-center justify-center gap-2 rounded-2xl border border-rose-500/20 bg-rose-500/5 px-6 text-center text-rose-700 dark:text-rose-400`}
    >
        <AlertCircle className="h-6 w-6 shrink-0" />
        <p className="text-sm font-bold">{title}</p>
        <p className="max-w-md text-sm text-rose-700/90 dark:text-rose-400/90">{message}</p>
        {onRetry && (
            <Button variant="outline" tone="rose" size="sm" onClick={onRetry} className="mt-2">
                Reintentar
            </Button>
        )}
    </div>
);

interface EmptyStateProps {
    icon?: ElementType;
    title: string;
    description?: string;
    action?: ReactNode;
}

export const EmptyState = ({ icon: IconComponent = Inbox, title, description, action }: EmptyStateProps) => (
    <div className="flex flex-col items-center justify-center gap-3 px-5 py-16 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-surface-muted">
            <IconComponent className="h-6 w-6 text-text-placeholder" />
        </div>
        <p className="text-sm font-medium text-text-main">{title}</p>
        {description && <p className="max-w-sm text-xs text-text-muted">{description}</p>}
        {action}
    </div>
);
