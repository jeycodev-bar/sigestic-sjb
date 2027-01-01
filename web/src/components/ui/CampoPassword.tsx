import { forwardRef, useState, type InputHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';

/** Contraseña oculta por defecto, con opción de mostrarla para revisarla. */
export const CampoPassword = forwardRef<HTMLInputElement, Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>>(
    ({ className = '', ...props }, ref) => {
        const [visible, setVisible] = useState(false);
        const Icono = visible ? EyeOff : Eye;

        return (
            <span className="relative block">
                <input {...props} ref={ref} type={visible ? 'text' : 'password'} className={`${className} pr-10`} />
                <button
                    type="button"
                    onClick={() => { setVisible((v) => !v); }}
                    aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    aria-pressed={visible}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-text-muted"
                >
                    <Icono className="h-4 w-4" aria-hidden="true" />
                </button>
            </span>
        );
    }
);
CampoPassword.displayName = 'CampoPassword';
