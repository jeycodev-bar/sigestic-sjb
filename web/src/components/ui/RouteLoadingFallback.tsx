// web/src/components/ui/RouteLoadingFallback.tsx
import { Loader2 } from 'lucide-react';

/**
 * Fallback mostrado por <Suspense> mientras se descarga el chunk de una
 * ruta con lazy loading. Usa min-h-screen (no h-screen) para no generar
 * un salto de layout cuando aparece dentro de <MainLayout>, donde ya
 * hay un <Header>/<Sidebar> ocupando parte del viewport.
 */
export const RouteLoadingFallback = () => (
    <div className="flex min-h-[60vh] w-full items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-brand-primary" />
    </div>
);