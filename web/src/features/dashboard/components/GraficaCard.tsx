// web/src/features/dashboard/components/GraficaCard.tsx
interface GraficaCardProps {
    titulo: string;
    descripcion: string;
    periodo: string;
    children: React.ReactNode;
    colSpan?: 1 | 2; // antes se declaraba y nunca se aplicaba — fix
}

export const GraficaCard = ({ titulo, descripcion, periodo, children, colSpan = 1 }: GraficaCardProps) => (
    <div className={`bg-surface-main rounded-xl border border-ui-border shadow-sm p-5 ${colSpan === 2 ? 'lg:col-span-2' : ''}`}>
        <div className="flex items-start justify-between gap-2 mb-1">
            <h3 className="text-sm font-semibold text-text-main">{titulo}</h3>
            <span className="flex-shrink-0 text-xs font-medium text-text-muted bg-surface-muted px-2 py-0.5 rounded-full">
                {periodo}
            </span>
        </div>
        <p className="text-xs text-text-placeholder mb-4">{descripcion}</p>
        {children}
    </div>
);