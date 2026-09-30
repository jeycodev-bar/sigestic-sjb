// web/src/components/ui/InputField.tsx
import { forwardRef, useState, type ReactNode, type InputHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface InputFieldProps extends InputHTMLAttributes<HTMLInputElement> {
    label: string;
    icon?: ReactNode;
    error?: string;
}

export const InputField = forwardRef<HTMLInputElement, InputFieldProps>(
    ({ label, icon, error, type = 'text', disabled, id, ...props }, ref) => {
        const [showPassword, setShowPassword] = useState(false);
        const isPassword = type === 'password';
        const inputType = isPassword ? (showPassword ? 'text' : 'password') : type;
        const inputId = id ?? props.name;

        return (
            <div>
                <label htmlFor={inputId} className="block text-sm font-semibold text-slate-700">
                    {label}
                </label>
                <div className="mt-2 relative rounded-md shadow-sm">
                    {icon && (
                        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                            {icon}
                        </div>
                    )}

                    <input
                        ref={ref}
                        id={inputId}
                        type={inputType}
                        disabled={disabled}
                        aria-invalid={error ? 'true' : 'false'}
                        aria-describedby={error ? `${inputId}-error` : undefined}
                        className={`block w-full rounded-lg border-0 py-2.5 ${icon ? 'pl-10' : 'pl-4'} ${isPassword ? 'pr-10' : 'pr-4'} ring-1 ring-inset ${error ? 'ring-red-500 focus:ring-red-500' : 'ring-slate-300 focus:ring-brand-primary'
                            } bg-white text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-inset sm:text-sm sm:leading-6 transition-all duration-200 outline-none disabled:opacity-60`}
                        {...props}
                    />

                    {isPassword && (
                        <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                            <button
                                type="button"
                                onClick={() => { setShowPassword(!showPassword); }}
                                disabled={disabled}
                                className="text-slate-400 hover:text-slate-600 focus:outline-none focus:text-brand-primary transition-colors disabled:opacity-60"
                                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                            >
                                {showPassword ? <EyeOff className="h-5 w-5" aria-hidden="true" /> : <Eye className="h-5 w-5" aria-hidden="true" />}
                            </button>
                        </div>
                    )}
                </div>
                {error && (
                    <p className="mt-2 text-sm text-red-600" id={`${inputId}-error`}>
                        {error}
                    </p>
                )}
            </div>
        );
    }
);

InputField.displayName = 'InputField';