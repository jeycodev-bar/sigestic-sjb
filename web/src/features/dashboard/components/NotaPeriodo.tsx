// web/src/features/dashboard/components/NotaPeriodo.tsx
import { Info } from 'lucide-react';

export const NotaPeriodo = ({ texto }: { texto: string }) => (
    <div className="flex items-start gap-2 p-3 bg-blue-500/5 rounded-lg border border-blue-500/20">
        <Info className="h-4 w-4 text-blue-500 flex-shrink-0 mt-0.5" />
        <p className="text-xs text-blue-700 dark:text-blue-400">{texto}</p>
    </div>
);