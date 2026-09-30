// web/src/features/dashboard/components/NotaPeriodo.tsx
import { Info, X } from 'lucide-react';
import { useState } from 'react';

interface NotaPeriodoProps {
    texto: string;
    titulo?: string;
    dismissible?: boolean;
}

export const NotaPeriodo = ({ texto, titulo, dismissible = false }: NotaPeriodoProps) => {
    const [visible, setVisible] = useState(true);

    if (!visible) return null;

    return (
        <div
            role="note"
            aria-label="Nota informativa"
            className="flex items-start gap-3 p-4 bg-blue-50 dark:bg-blue-900/20
                        rounded-lg border-double border-2 border-blue-200 dark:border-blue-800"
        >
            <Info className="h-6 w-6 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
                {titulo && <h3 className="text-sm font-semibold text-blue-700 dark:text-blue-300">{titulo}</h3>}
                <p className="text-sm text-blue-700 dark:text-blue-400">{texto}</p>
            </div>
            {dismissible && (
                <button
                    onClick={() => setVisible(false)}
                    className="text-blue-500 hover:text-blue-700 dark:hover:text-blue-300"
                    aria-label="Cerrar nota"
                >
                    <X className="h-4 w-4" />
                </button>
            )}
        </div>
    );
};
