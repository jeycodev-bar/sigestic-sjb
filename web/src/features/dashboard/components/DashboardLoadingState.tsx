// web/src/features/dashboard/components/DashboardLoadingState.tsx
import { Loader2 } from 'lucide-react';

export const DashboardLoadingState = () => (
    <div className="flex justify-center items-center h-96">
        <Loader2 className="h-10 w-10 text-brand-primary animate-spin" />
    </div>
);