// web/src/features/dashboard/components/DashboardErrorState.tsx
import { AlertCircle, RefreshCw } from 'lucide-react';

export const DashboardErrorState = ({ onRetry }: { onRetry: () => void }) => (
    <div className="flex flex-col items-center justify-center h-96 gap-3 text-rose-500">
        <AlertCircle className="h-12 w-12" />
        <p className="font-medium">No se pudo cargar el dashboard</p>
        <p className="text-sm text-text-muted">Verifica tu conexión e intenta de nuevo</p>
        <button
            onClick={onRetry}
            className="mt-2 flex items-center gap-2 px-4 py-2 text-sm text-brand-primary border border-brand-primary/30 rounded-md hover:bg-brand-primary/10 transition-colors"
        >
            <RefreshCw className="h-4 w-4" />
            Reintentar
        </button>
    </div>
);