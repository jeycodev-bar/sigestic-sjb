// web/src/components/layout/MainLayout.tsx
// import { Outlet } from 'react-router-dom';
// import { Sidebar } from './Sidebar';
// import { Header } from './Header';

// export const MainLayout = () => {
//     return (
//         <div className="flex h-screen w-full overflow-hidden bg-slate-50 font-sans text-slate-900">
//             {/* Menú Lateral */}
//             <Sidebar />

//             {/* Contenedor Principal */}
//             <div className="flex flex-1 flex-col overflow-hidden relative">

//                 {/* Efecto de resplandor de fondo superior (Opcional, muy usado en interfaces modernas) */}
//                 <div className="absolute top-0 left-0 right-0 h-64 bg-gradient-to-b from-blue-50/50 to-transparent pointer-events-none -z-10"></div>

//                 <Header />
//                 {/* Área de Contenido */}
//                 {/* bg-slate-50 base, con un padding generoso para pantallas grandes */}
//                 <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 scroll-smooth scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-transparent">
//                     {/* <div className="mx-auto max-w-7xl h-full"> */}
//                     <div className="mx-auto w-full max-w-7xl">
//                         <Outlet />
//                     </div>
//                 </main>
//             </div>
//         </div>
//     );
// };




// web/src/components/layout/MainLayout.tsx
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

export const MainLayout = () => {
    return (
        <div className="flex h-screen w-full overflow-hidden bg-slate-50 dark:bg-slate-900 font-sans text-slate-900 dark:text-slate-100 transition-colors duration-300">

            {/* Menú Lateral */}
            <Sidebar />

            {/* Contenedor Principal */}
            <div className="flex flex-1 flex-col overflow-hidden relative">

                {/* Efecto de resplandor de fondo superior */}
                <div className="absolute top-0 left-0 right-0 h-64 bg-gradient-to-b from-blue-50/50 dark:from-blue-900/20 to-transparent pointer-events-none -z-10 transition-colors duration-300"></div>

                <Header />

                {/* Área de Contenido */}
                <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 scroll-smooth scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-700 scrollbar-track-transparent">
                    <div className="mx-auto w-full max-w-7xl">
                        <Outlet />
                    </div>
                </main>
            </div>
        </div>
    );
};