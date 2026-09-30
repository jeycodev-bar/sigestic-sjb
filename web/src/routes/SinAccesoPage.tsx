// web/src/routes/SinAccesoPage.tsx
import { useLocation, useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Button } from '../components/ui';

interface LocationState {
    from?: { pathname: string };
}

/**
 * Destino de RoleGuard cuando el usuario autenticado no tiene el rol
 * requerido para la ruta solicitada. Antes RoleGuard apuntaba a
 * '/sin-acceso' sin que esa ruta existiera — caía al catch-all '*' y
 * terminaba en '/', perdiendo silenciosamente el `state.from` que
 * RoleGuard ya construye. Esta página es el destino real, y aprovecha
 * ese state para explicar qué intentó visitar el usuario.
 */
export const SinAccesoPage = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const state = location.state as LocationState | null;
    const rutaSolicitada = state?.from?.pathname;

    return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-rose-500/10">
                <ShieldAlert className="h-8 w-8 text-rose-500" />
            </div>

            <div>
                <h1 className="text-xl font-bold text-text-main">No tienes acceso a esta sección</h1>
                <p className="mt-1.5 max-w-sm text-sm text-text-muted">
                    {rutaSolicitada
                        ? `Tu rol actual no tiene permiso para ver "${rutaSolicitada}".`
                        : 'Tu rol actual no tiene permiso para ver esta sección.'}
                    {' '}Si crees que esto es un error, contacta a un administrador.
                </p>
            </div>

            <Button onClick={() => { navigate('/', { replace: true }); }}>
                Volver al inicio
            </Button>
        </div>
    );
};