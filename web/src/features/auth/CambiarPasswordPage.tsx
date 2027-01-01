import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { useAuth } from '../../hooks/useAuth';
import { CampoPassword } from '../../components/ui/CampoPassword';
import { PASSWORD_MINIMO, problemaPassword } from '../../lib/password';
import { api } from '../../config/axios';
import type { ApiResponse } from '../../types';

const campo = 'mt-1 block w-full rounded-md border border-ui-border bg-surface-main text-text-main py-2 px-3 text-sm';

export const CambiarPasswordPage = () => {
    const { user, login, logout } = useAuth();
    const navigate = useNavigate();
    const obligatorio = user?.debe_cambiar_password === true;
    const [actual, setActual] = useState('');
    const [nueva, setNueva] = useState('');
    const [repetida, setRepetida] = useState('');

    const cambiar = useMutation({
        mutationFn: async () => {
            const { data } = await api.post<ApiResponse<{ token: string }>>('/auth/cambiar-password', {
                password_actual: actual,
                password_nueva: nueva,
            });
            if (!data.data) throw new Error(data.error ?? 'No se pudo cambiar la contraseña');
            return data.data.token;
        },
        onSuccess: (token) => {
            if (user) login(token, { ...user, debe_cambiar_password: false });
            toast.success('Contraseña actualizada', { description: 'Las demás sesiones se cerraron.' });
            navigate('/', { replace: true });
        },
    });

    const problema = problemaPassword(nueva);
    const aviso =
        nueva !== '' && problema
            ? problema
            : repetida !== '' && repetida !== nueva
              ? 'Las contraseñas no coinciden'
              : null;
    const completo = actual !== '' && problema === null && repetida === nueva;

    return (
        <main className="flex min-h-screen items-center justify-center bg-surface-muted p-4">
            <form
                onSubmit={(e) => { e.preventDefault(); if (completo) cambiar.mutate(); }}
                className="w-full max-w-sm space-y-4 rounded-xl border border-ui-border bg-surface-main p-6 text-sm text-text-main shadow-sm"
            >
                <h1 className="text-lg font-semibold">Cambiar contraseña</h1>
                <p className="text-text-muted">
                    {obligatorio
                        ? 'Antes de continuar, reemplaza la contraseña temporal.'
                        : 'Al cambiarla se cerrarán tus otras sesiones.'}{' '}
                    Usa una frase de al menos {PASSWORD_MINIMO} caracteres.
                </p>
                <div>
                    <label htmlFor="password-actual">Contraseña actual</label>
                    <CampoPassword id="password-actual" autoComplete="current-password" value={actual} onChange={(e) => { setActual(e.target.value); }} className={campo} />
                </div>
                <div>
                    <label htmlFor="password-nueva">Nueva contraseña</label>
                    <CampoPassword id="password-nueva" autoComplete="new-password" value={nueva} onChange={(e) => { setNueva(e.target.value); }} className={campo} />
                </div>
                <div>
                    <label htmlFor="password-repetida">Repite la nueva contraseña</label>
                    <CampoPassword id="password-repetida" autoComplete="new-password" value={repetida} onChange={(e) => { setRepetida(e.target.value); }} className={campo} />
                </div>
                {aviso && <p role="alert" className="text-xs text-red-500">{aviso}</p>}
                <div className="flex justify-between gap-2">
                    <button
                        type="button"
                        onClick={() => { if (obligatorio) logout(); else navigate(-1); }}
                        className="rounded-md border border-ui-border px-4 py-2"
                    >
                        {obligatorio ? 'Cerrar sesión' : 'Cancelar'}
                    </button>
                    <button type="submit" disabled={!completo || cambiar.isPending} className="rounded-md bg-brand-primary px-4 py-2 font-medium text-white disabled:opacity-60">
                        Guardar
                    </button>
                </div>
            </form>
        </main>
    );
};
