// web/src/routes/AppRouter.tsx
import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { RoleGuard } from './RoleGuard';
import { MainLayout } from '../components/layout/MainLayout';
import { RouteLoadingFallback } from '../components/ui/RouteLoadingFallback';

// ── Carga inmediata (eager) ──────────────────────────────────────────────────
// Login (primera pantalla de toda sesión), Dashboard (ruta raíz para los 3
// roles) y Tickets (módulo transversal, visitado por el 100% de usuarios)
// nunca se benefician de diferirse — el usuario los necesita de inmediato
// en todo flujo real, así que hacerlos lazy solo añadiría una espera de
// red sin reducir trabajo neto.
import { Login } from '../features/auth/Login';
import { CambiarPasswordPage } from '../features/auth/CambiarPasswordPage';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { TicketsPage } from '../features/tickets/TicketsPage';
import { TicketDetallePage } from '../features/tickets/TicketDetallePage';
import { SinAccesoPage } from './SinAccesoPage';

// ── Carga diferida (lazy) ──────────────────────────────────────────────────
// Todas restringidas a TECNICO/ADMINISTRADOR — nunca las visita un
// SOLICITANTE, así que ese rol jamás descarga su código. ReportesPage en
// particular arrastra jspdf + jspdf-autotable + xlsx (~630KB), la causa
// directa del warning de chunk grande en el build.
const InventarioPage = lazy(() =>
    import('../features/inventario/InventarioPage').then((m) => ({ default: m.InventarioPage }))
);
const ActivoDetallePage = lazy(() =>
    import('../features/inventario/ActivoDetallePage').then((m) => ({ default: m.ActivoDetallePage }))
);
const MantenimientosPage = lazy(() =>
    import('../features/mantenimientos/MantenimientosPage').then((m) => ({ default: m.MantenimientosPage }))
);
const MantenimientoDetallePage = lazy(() =>
    import('../features/mantenimientos/MantenimientoDetallePage').then((m) => ({ default: m.MantenimientoDetallePage }))
);
const UsuariosPage = lazy(() =>
    import('../features/usuarios/UsuariosPage').then((m) => ({ default: m.UsuariosPage }))
);
const ConfiguracionPage = lazy(() =>
    import('../features/configuracion/ConfiguracionPage').then((m) => ({ default: m.ConfiguracionPage }))
);
const ReportesPage = lazy(() =>
    import('../features/reportes/ReportesPage').then((m) => ({ default: m.ReportesPage }))
);

export const AppRouter = () => {
    return (
        <Routes>
            {/* Rutas Públicas */}
            <Route path="/login" element={<Login />} />

            {/* Rutas Protegidas (Requieren estar logueado) */}
            <Route element={<ProtectedRoute />}>
                <Route path="/cambiar-contrasena" element={<CambiarPasswordPage />} />
                <Route element={<MainLayout />}>
                    <Route path="/" element={<DashboardPage />} />
                    <Route path="/sin-acceso" element={<SinAccesoPage />} />

                    {/* Módulo de Tickets — todos los roles, contenido varía internamente */}
                    <Route path="/tickets" element={<TicketsPage />} />
                    <Route path="/tickets/:id" element={<TicketDetallePage />} />

                    {/* Rutas restringidas — TypeScript vigila que los strings de rol sean válidos */}
                    <Route element={<ProtectedRoute allowedRoles={['TECNICO', 'ADMINISTRADOR']} />}>
                        <Route
                            path="/inventario"
                            element={
                                <RoleGuard allowedRoles={['TECNICO', 'ADMINISTRADOR']}>
                                    <Suspense fallback={<RouteLoadingFallback />}>
                                        <InventarioPage />
                                    </Suspense>
                                </RoleGuard>
                            }
                        />
                        <Route
                            path="/inventario/:id"
                            element={
                                <RoleGuard allowedRoles={['TECNICO', 'ADMINISTRADOR']}>
                                    <Suspense fallback={<RouteLoadingFallback />}>
                                        <ActivoDetallePage />
                                    </Suspense>
                                </RoleGuard>
                            }
                        />
                    </Route>

                    <Route
                        path="/mantenimientos"
                        element={
                            <RoleGuard allowedRoles={['TECNICO', 'ADMINISTRADOR']}>
                                <Suspense fallback={<RouteLoadingFallback />}>
                                    <MantenimientosPage />
                                </Suspense>
                            </RoleGuard>
                        }
                    />
                    <Route
                        path="/mantenimientos/:id"
                        element={
                            <RoleGuard allowedRoles={['TECNICO', 'ADMINISTRADOR']}>
                                <Suspense fallback={<RouteLoadingFallback />}>
                                    <MantenimientoDetallePage />
                                </Suspense>
                            </RoleGuard>
                        }
                    />

                    <Route
                        path="/usuarios"
                        element={
                            <RoleGuard allowedRoles={['ADMINISTRADOR']}>
                                <Suspense fallback={<RouteLoadingFallback />}>
                                    <UsuariosPage />
                                </Suspense>
                            </RoleGuard>
                        }
                    />
                    <Route
                        path="/configuracion"
                        element={
                            <RoleGuard allowedRoles={['ADMINISTRADOR']}>
                                <Suspense fallback={<RouteLoadingFallback />}>
                                    <ConfiguracionPage />
                                </Suspense>
                            </RoleGuard>
                        }
                    />
                    <Route
                        path="/reportes"
                        element={
                            <RoleGuard allowedRoles={['ADMINISTRADOR']}>
                                <Suspense fallback={<RouteLoadingFallback />}>
                                    <ReportesPage />
                                </Suspense>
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