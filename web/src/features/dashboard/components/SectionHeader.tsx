// web/src/features/dashboard/components/SectionHeader.tsx
interface SectionHeaderProps {
    titulo: string;
    descripcion: string;
}

export const SectionHeader = ({ titulo, descripcion }: SectionHeaderProps) => (
    <div className="mb-3">
        <h2 className="text-xs font-semibold text-text-muted uppercase tracking-wide">{titulo}</h2>
        <p className="text-xs text-text-placeholder mt-0.5">{descripcion}</p>
    </div>
);