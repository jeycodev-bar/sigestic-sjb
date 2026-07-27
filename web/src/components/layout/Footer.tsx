// web/src/components/layout/Footer.tsx
import pkg from '../../../package.json';

export const Footer = () => {
    return (
        <footer className="border-t bg-slate-50 p-3 text-center text-sm text-slate-500">
            <div className="flex justify-between max-w-7xl mx-auto">
                <span>Licencia Activa - Rol: Administrador</span>
                <span>Versión {pkg.version}</span>
                <a href="/help" className="hover:underline">Centro de ayuda</a>
            </div>
        </footer>
    );
};
