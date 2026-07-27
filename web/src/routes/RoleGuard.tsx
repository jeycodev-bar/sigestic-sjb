// web/src/routes/RoleGuard.tsx
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import type { RolUsuario } from '../types';

interface Props {
    allowedRoles: RolUsuario[];
    children: React.ReactNode;
}

export const RoleGuard = ({ allowedRoles, children }: Props) => {
    const { user, isLoading } = useAuth();
    const location = useLocation();

    // Mientras verifica la sesión, no redirigir todavía
    if (isLoading) return null;

    if (!user || !allowedRoles.includes(user.rol)) {
        return <Navigate to="/sin-acceso" state={{ from: location }} replace />;
    }

    return <>{children}</>;
};