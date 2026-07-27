// web/src/features/auth/Login.tsx
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { api } from '../../config/axios';
import { useAuth } from '../../hooks/useAuth';
import { Lock, Mail, Loader2, AlertCircle, Eye, EyeOff } from 'lucide-react';
import type { ApiResponse, Usuario } from '../../types';

import logoMuni from '../../assets/logo_muni_sjb.webp';

const loginSchema = z.object({
    email: z.string().min(1, 'El correo es requerido').email('Formato de correo electrónico inválido'),
    password: z.string().min(6, 'La contraseña debe tener al menos 6 caracteres'),
});

type LoginFormInputs = z.infer<typeof loginSchema>;

interface LoginResponse {
    token: string;
    user: Usuario;
}

export const Login = () => {
    const [serverError, setServerError] = useState<string | null>(null);
    const [showPassword, setShowPassword] = useState(false);
    const { login } = useAuth();
    const navigate = useNavigate();

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<LoginFormInputs>({
        resolver: zodResolver(loginSchema),
    });

    const onSubmit = async (data: LoginFormInputs) => {
        try {
            setServerError(null);

            const response = await api.post<ApiResponse<LoginResponse>>('/auth/login', {
                email: data.email,
                password: data.password,
            });

            if (response.data.success && response.data.data) {
                const { token, user } = response.data.data;
                login(token, user);
                navigate('/', { replace: true });
            }
        } catch (error) {
            const mensajeError = error instanceof Error
                ? error.message
                : 'Ocurrió un error inesperado. Revisa tu conexión.';

            setServerError(mensajeError);
        }
    };

    return (
        <div className="flex min-h-screen flex-col justify-center bg-slate-50 py-4 sm:px-6 lg:px-8">
            {/* Cabecera / Logo */}
            {/* <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
                <img
                    className="mx-auto h-64 w-auto object-contain"
                    // className="mx-auto w-full max-w-xs object-contain"
                    src={logoMuni}
                    alt="Logo Municipalidad Distrital de San Juan Bautista"
                />
                <h2 className="mt-1 text-center text-3xl font-extrabold tracking-tight text-slate-900">
                    SIGETIC
                </h2>
                <p className="mt-2 text-center text-sm font-medium text-slate-600">
                    Municipalidad Distrital de San Juan Bautista
                </p>
            </div> */}

            {/* Contenedor del Formulario */}
            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
                <div className="bg-white px-4 py-8 shadow-2xl sm:rounded-2xl sm:px-10 border border-slate-100">
                    <form className="space-y-6" onSubmit={handleSubmit(onSubmit)} noValidate>

                        {/* Cabecera / Logo */}
                        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
                            <img
                                className="mx-auto h-64 w-auto object-contain"
                                // className="mx-auto w-full max-w-xs object-contain"
                                src={logoMuni}
                                alt="Logo Municipalidad Distrital de San Juan Bautista"
                            />
                            <h2 className="mt-1 text-center text-3xl font-extrabold tracking-tight text-slate-900">
                                SIGETIC
                            </h2>
                            <p className="mt-2 text-center text-sm font-medium text-slate-600">
                                Municipalidad Distrital de San Juan Bautista
                            </p>
                        </div>

                        {/* Alerta de Error Global */}
                        {serverError && (
                            <div className="animate-in fade-in slide-in-from-top-2 flex items-center gap-3 rounded-lg bg-red-50 p-4 text-sm text-red-800 border border-red-200">
                                <AlertCircle className="h-5 w-5 flex-shrink-0 text-red-600" />
                                <p className="font-medium">{serverError}</p>
                            </div>
                        )}

                        {/* Campo: Correo Electrónico */}
                        <div>
                            <label htmlFor="email" className="block text-sm font-semibold text-slate-700">
                                Correo electrónico
                            </label>
                            <div className="mt-2 relative rounded-md shadow-sm">
                                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                                    <Mail className="h-5 w-5 text-slate-400" aria-hidden="true" />
                                </div>
                                <input
                                    id="email"
                                    type="email"
                                    autoComplete="email"
                                    aria-invalid={errors.email ? "true" : "false"}
                                    aria-describedby={errors.email ? "email-error" : undefined}
                                    {...register('email')}
                                    className={`block w-full rounded-lg border-0 py-2.5 pl-10 ring-1 ring-inset ${errors.email
                                        ? 'ring-red-500 focus:ring-red-500'
                                        : 'ring-slate-300 focus:ring-blue-600'
                                        } bg-white text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-inset sm:text-sm sm:leading-6 transition-all duration-200 outline-none`}
                                    placeholder="usuario@sanjuanbautista.gob.pe"
                                />
                            </div>
                            {errors.email && (
                                <p className="mt-2 text-sm text-red-600" id="email-error">
                                    {errors.email.message}
                                </p>
                            )}
                        </div>

                        {/* Campo: Contraseña */}
                        <div>
                            <label htmlFor="password" className="block text-sm font-semibold text-slate-700">
                                Contraseña
                            </label>
                            <div className="mt-2 relative rounded-md shadow-sm">
                                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                                    <Lock className="h-5 w-5 text-slate-400" aria-hidden="true" />
                                </div>
                                <input
                                    id="password"
                                    type={showPassword ? 'text' : 'password'}
                                    autoComplete="current-password"
                                    aria-invalid={errors.password ? "true" : "false"}
                                    aria-describedby={errors.password ? "password-error" : undefined}
                                    {...register('password')}
                                    className={`block w-full rounded-lg border-0 py-2.5 pl-10 pr-10 ring-1 ring-inset ${errors.password
                                        ? 'ring-red-500 focus:ring-red-500'
                                        : 'ring-slate-300 focus:ring-blue-600'
                                        } bg-white text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-inset sm:text-sm sm:leading-6 transition-all duration-200 outline-none`}
                                    placeholder="••••••••"
                                />
                                <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword(!showPassword)}
                                        className="text-slate-400 hover:text-slate-600 focus:outline-none focus:text-blue-600 transition-colors"
                                        aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                                    >
                                        {showPassword ? (
                                            <EyeOff className="h-5 w-5" aria-hidden="true" />
                                        ) : (
                                            <Eye className="h-5 w-5" aria-hidden="true" />
                                        )}
                                    </button>
                                </div>
                            </div>
                            {errors.password && (
                                <p className="mt-2 text-sm text-red-600" id="password-error">
                                    {errors.password.message}
                                </p>
                            )}
                        </div>

                        {/* Botón de Submit */}
                        <div className="pt-2">
                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="flex w-full justify-center items-center rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-70 disabled:cursor-not-allowed transition-all duration-200"
                            >
                                {isSubmitting ? (
                                    <>
                                        <Loader2 className="mr-2 h-5 w-5 animate-spin" aria-hidden="true" />
                                        <span>Ingresando al sistema...</span>
                                    </>
                                ) : (
                                    'Iniciar Sesión'
                                )}
                            </button>
                        </div>
                    </form>
                </div>

                {/* Pie de página opcional */}
                <p className="mt-8 text-center text-xs text-slate-500">
                    &copy; {new Date().getFullYear()} Municipalidad Distrital de San Juan Bautista. <br /> Todos los derechos reservados.
                </p>
            </div>
        </div>
    );
};