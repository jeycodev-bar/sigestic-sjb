// web/src/features/dashboard/components/EmptyChart.tsx
export const EmptyChart = ({ mensaje }: { mensaje: string }) => (
    <div className="flex items-center justify-center h-40 text-sm text-text-placeholder">
        {mensaje}
    </div>
);