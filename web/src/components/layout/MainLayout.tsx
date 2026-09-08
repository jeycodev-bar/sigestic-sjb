// web/src/components/layout/MainLayout.tsx
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { useTicketSocket } from '../../hooks/useTicketSocket'; //Para escuchar todos los cambios en tiempo real
import { useMantenimientoSocket } from '../../hooks/useMantenimientoSocket';

export const MainLayout = () => {

    // Activa la sincronización en tiempo real de tickets (crear/asignar/
    // cambiar estado) para toda la sesión autenticada, sin importar en qué
    // pantalla esté el usuario — mismo patrón que la campana de notificaciones.
    useTicketSocket();
    useMantenimientoSocket();

    return (
        <div className="flex h-dvh w-full overflow-hidden bg-app font-sans text-text-main">

            {/* Skip-link accesible: visible solo al recibir foco por teclado */}
            <a
                href="#contenido-principal"
                className="
                    sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100]
                    focus:rounded-md focus:bg-brand-primary focus:px-4 focus:py-2
                    focus:text-white focus:shadow-elegant
                "
            >
                Saltar al contenido principal
            </a>

            <Sidebar />

            <div className="relative flex flex-1 flex-col overflow-hidden">
                {/* Resplandor decorativo superior, alineado a la paleta de marca */}
                <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-64 bg-gradient-to-b from-brand-primary/10 to-transparent"
                />

                <Header />
                <main
                    id="contenido-principal"
                    tabIndex={-1}
                    className="flex-1 overflow-y-auto scroll-smooth p-4 sm:p-6 lg:p-8 scrollbar-thin-app"
                >
                    <div className="mx-auto w-full max-w-7xl">
                        <Outlet />
                    </div>
                </main>
            </div>
        </div>
    );
};