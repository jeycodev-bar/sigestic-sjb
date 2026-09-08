// web/src/routes/AppRouter.tsx
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute'; // Corregí el nombre del archivo importado
import { Login } from '../features/auth/Login';
import { MainLayout } from '../components/layout/MainLayout';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { TicketsPage } from '../features/tickets/TicketsPage';
import { TicketDetallePage } from '../features/tickets/TicketDetallePage';

import { InventarioPage } from '../features/inventario/InventarioPage';
import { ActivoDetallePage } from '../features/inventario/ActivoDetallePage';
import { RoleGuard } from './RoleGuard';
import { MantenimientosPage } from '../features/mantenimientos/MantenimientosPage';
import { MantenimientoDetallePage } from '../features/mantenimientos/MantenimientoDetallePage';
import { UsuariosPage } from '../features/usuarios/UsuariosPage';
import { ConfiguracionPage } from '../features/configuracion/ConfiguracionPage';
import { ReportesPage } from '../features/reportes/ReportesPage';

export const AppRouter = () => {
    return (
        <Routes>
            {/* Rutas Públicas */}
            <Route path="/login" element={<Login />} />

            {/* Rutas Protegidas (Requieren estar logueado) */}
            <Route element={<ProtectedRoute />}>
                <Route element={<MainLayout />}>
                    <Route path="/" element={<DashboardPage />} />

                    {/* Módulo de Tickets (Todos pueden ver esto, el contenido variará por rol internamente) */}
                    <Route path="/tickets" element={<TicketsPage />} />

                    <Route path="/tickets/:id" element={<TicketDetallePage />} />

                    {/* Rutas Restringidas (Solo roles específicos) */}
                    {/* TypeScript ahora vigila que estos strings sean válidos según RolUsuario */}
                    <Route element={<ProtectedRoute allowedRoles={['TECNICO', 'ADMINISTRADOR']} />}>

                        <Route
                            path="/inventario"
                            element={
                                <RoleGuard allowedRoles={['TECNICO', 'ADMINISTRADOR']}>
                                    <InventarioPage />
                                </RoleGuard>
                            }
                        />
                        <Route
                            path="/inventario/:id"
                            element={
                                <RoleGuard allowedRoles={['TECNICO', 'ADMINISTRADOR']}>
                                    <ActivoDetallePage />
                                </RoleGuard>
                            }
                        />

                    </Route>
                    <Route
                        path="/mantenimientos"
                        element={
                            <RoleGuard allowedRoles={['TECNICO', 'ADMINISTRADOR']}>
                                <MantenimientosPage />
                            </RoleGuard>
                        }
                    />
                    <Route
                        path="/mantenimientos/:id"
                        element={
                            <RoleGuard allowedRoles={['TECNICO', 'ADMINISTRADOR']}>
                                <MantenimientoDetallePage />
                            </RoleGuard>
                        }
                    />
                    <Route
                        path="/usuarios"
                        element={
                            <RoleGuard allowedRoles={['ADMINISTRADOR']}>
                                <UsuariosPage />
                            </RoleGuard>
                        }
                    />
                    <Route
                        path="/configuracion"
                        element={
                            <RoleGuard allowedRoles={['ADMINISTRADOR']}>
                                <ConfiguracionPage />
                            </RoleGuard>
                        }
                    />

                    <Route
                        path="/reportes"
                        element={
                            <RoleGuard allowedRoles={['ADMINISTRADOR']}>
                                <ReportesPage />
                            </RoleGuard>
                        }
                    />
                </Route>
            </Route>

            {/* Fallback 404 - Redirige al inicio */}
            <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
    );
};