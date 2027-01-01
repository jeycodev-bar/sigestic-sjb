// web/src/routes/ProtectedRoute.tsx
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Loader2 } from 'lucide-react';
import type { RolUsuario } from '../types';

interface ProtectedRouteProps {
    allowedRoles?: RolUsuario[]; // <-- Adiós a los strings manuales, hola tipado estricto
}

export const ProtectedRoute = ({ allowedRoles }: ProtectedRouteProps) => {
    const { isAuthenticated, isLoading, user } = useAuth();
    const { pathname } = useLocation();

    // 1. Mientras verifica el token
    if (isLoading) {
        return (
            <div className="flex h-screen w-full items-center justify-center bg-gray-50">
                <Loader2 className="h-10 w-10 animate-spin text-blue-600" />
            </div>
        );
    }

    // 2. Si no está logueado
    if (!isAuthenticated || !user) {
        return <Navigate to="/login" replace />;
    }

    // 3. Control de Acceso por Roles (RBAC)
    // Con contraseña temporal solo se puede llegar a la pantalla de cambio
    if (user.debe_cambiar_password && pathname !== '/cambiar-contrasena') {
        return <Navigate to="/cambiar-contrasena" replace />;
    }

    if (allowedRoles && !allowedRoles.includes(user.rol)) {
        return <Navigate to="/" replace />;
    }

    // 4. Si pasa todas las pruebas
    return <Outlet />;
};