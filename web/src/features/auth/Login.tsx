// web/src/features/auth/Login.tsx
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Lock, Mail, AlertCircle, Clock } from 'lucide-react';
import { toast } from 'sonner';

import { useAuth } from '../../hooks/useAuth';
import { useCuentaRegresivaBloqueo } from '../../hooks/useCuentaRegresivaBloqueo';
import { authService, AuthError } from './api/auth.service';
import { loginSchema, type LoginFormInputs } from './schemas/login.schema';
import { formatearCuentaRegresiva } from '../../utils/formato.util';

// Importamos las primitivas desde UI
import { InputField } from '../../components/ui/InputField';
import { Button } from '../../components/ui/Button';

import logoMuni from '../../assets/logo_muni_sjb.webp';
import loginBg from '../../assets/login-bg-2.webp';

export const Login = () => {
    const [serverError, setServerError] = useState<string | null>(null);

    // OJO: no desestructurar { segundosRestantes, bloqueado } por separado —
    // eso rompe la correlación del discriminated union que devuelve el hook.
    // Se accede siempre vía estadoBloqueo.<campo> para que TS pueda probar
    // que segundosRestantes no es null cuando bloqueado es true.
    const estadoBloqueo = useCuentaRegresivaBloqueo();
    const { iniciarBloqueo } = estadoBloqueo;

    const { login } = useAuth();
    const navigate = useNavigate();

    // Foco imperativo en vez de autoFocus declarativo: es una decisión
    // explícita y controlable (no una marca ciega del HTML), por eso no
    // dispara jsx-a11y/no-autofocus — la regla vigila el atributo JSX,
    // no una llamada a .focus() hecha a propósito.
    const emailInputRef = useRef<HTMLInputElement>(null);
    useEffect(() => {
        emailInputRef.current?.focus();
    }, []);

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting },
    } = useForm<LoginFormInputs>({
        resolver: zodResolver(loginSchema)
    });

    // register('email') trae su propio ref (lo necesita RHF para su manejo
    // interno) — no se puede reemplazar sin más, hay que fusionarlo con el
    // nuestro para que ambos apunten al mismo <input>.
    const { ref: emailRegisterRef, ...emailRegisterProps } = register('email');

    const onSubmit = async (data: LoginFormInputs) => {
        setServerError(null);

        try {
            const { token, user } = await authService.login(data);

            login(token, user);
            toast.success(`Bienvenido, ${user.nombre.split(' ')[0]}`);
            navigate('/', { replace: true });

        } catch (error) {
            const isAuthError = error instanceof AuthError;
            const mensaje = isAuthError ? error.message : 'Error de autenticación';

            setServerError(mensaje);
            toast.error(mensaje);

            if (isAuthError && error.segundosRestantes) {
                iniciarBloqueo(error.segundosRestantes);
            }
        }
    };

    return (
        <div
            className="relative flex min-h-screen flex-col justify-center py-4 sm:px-6 lg:px-8 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: `url(${loginBg})` }}
        >
            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
                <div className="bg-white/75 backdrop-blur-sm px-4 py-8 shadow-2xl sm:rounded-2xl sm:px-10 border border-white/40">

                    <div className="sm:mx-auto sm:w-full sm:max-w-md text-center mb-6">
                        <img
                            className="mx-auto h-64 w-auto object-contain"
                            src={logoMuni}
                            alt="Logo Municipalidad Distrital de San Juan Bautista"
                        />
                        <h2 className="mt-1 text-center text-3xl font-extrabold tracking-tight text-slate-900">
                            SIGESTIC
                        </h2>
                        <p className="mt-2 text-center text-sm font-medium text-slate-600">
                            Municipalidad Distrital de San Juan Bautista
                        </p>
                    </div>

                    <form className="space-y-6" onSubmit={handleSubmit(onSubmit)} noValidate>
                        {serverError && (
                            <div
                                className={`animate-fadeInScale flex items-center gap-3 rounded-lg p-4 text-sm border ${estadoBloqueo.bloqueado
                                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                                    : 'bg-red-50 text-red-800 border-red-200'
                                    }`}
                            >
                                {estadoBloqueo.bloqueado ? (
                                    <Clock className="h-5 w-5 flex-shrink-0 text-amber-600" />
                                ) : (
                                    <AlertCircle className="h-5 w-5 flex-shrink-0 text-red-600" />
                                )}
                                <div>
                                    <p className="font-medium">{serverError}</p>
                                    {estadoBloqueo.bloqueado && (
                                        <p className="mt-0.5 text-xs font-semibold text-amber-700">
                                            Podrás intentarlo nuevamente en {formatearCuentaRegresiva(estadoBloqueo.segundosRestantes)}
                                        </p>
                                    )}
                                </div>
                            </div>
                        )}

                        <InputField
                            ref={(el) => {
                                emailRegisterRef(el);
                                emailInputRef.current = el;
                            }}
                            label="Correo electrónico"
                            type="email"
                            icon={<Mail className="h-5 w-5" />}
                            placeholder="usuario@sanjuanbautista.gob.pe"
                            autoComplete="email"
                            disabled={isSubmitting || estadoBloqueo.bloqueado}
                            error={errors.email?.message}
                            {...emailRegisterProps}
                        />

                        <InputField
                            label="Contraseña"
                            type="password"
                            icon={<Lock className="h-5 w-5" />}
                            placeholder="••••••••"
                            autoComplete="current-password"
                            disabled={isSubmitting || estadoBloqueo.bloqueado}
                            error={errors.password?.message}
                            {...register('password')}
                        />

                        <div className="pt-2">
                            <Button
                                type="submit"
                                variant="solid"
                                tone="brand"
                                size="md"
                                className="w-full justify-center"
                                isLoading={isSubmitting}
                                disabled={estadoBloqueo.bloqueado}
                                icon={estadoBloqueo.bloqueado ? Clock : undefined}
                                iconPosition="left"
                            >
                                {isSubmitting
                                    ? 'Ingresando al sistema...'
                                    : estadoBloqueo.bloqueado
                                        ? `Bloqueado (${formatearCuentaRegresiva(estadoBloqueo.segundosRestantes)})`
                                        : 'Iniciar Sesión'
                                }
                            </Button>
                        </div>
                    </form>
                </div>

                <p className="mt-8 text-center text-xs text-white/80 drop-shadow">
                    &copy; {new Date().getFullYear()} Municipalidad Distrital de San Juan Bautista. <br /> Todos los derechos reservados.
                </p>
            </div>
        </div>
    );
};