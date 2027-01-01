import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { toast } from 'sonner';
import { ModalShell } from '../../../components/ui/ModalShell';
import { CampoPassword } from '../../../components/ui/CampoPassword';
import { problemaPassword } from '../../../lib/password';
import { api } from '../../../config/axios';

interface Props {
    usuario: { id: string; nombre: string };
    onClose: () => void;
}

export const RestablecerPasswordModal = ({ usuario, onClose }: Props) => {
    const [password, setPassword] = useState('');
    const problema = problemaPassword(password);
    const restablecer = useMutation({
        mutationFn: () => api.patch(`/usuarios/${usuario.id}/password`, { password }),
        onSuccess: () => {
            toast.success('Contraseña restablecida', { description: usuario.nombre });
            onClose();
        },
    });

    return (
        <ModalShell isOpen onClose={onClose} titulo="Restablecer contraseña">
            <div className="p-5 space-y-4 text-sm text-text-main">
                <p>
                    Define una contraseña temporal para <strong>{usuario.nombre}</strong>. Se cerrarán sus sesiones y
                    deberá cambiarla al ingresar.
                </p>
                <div>
                    <label htmlFor="password-temporal">Contraseña temporal (mínimo 12 caracteres)</label>
                    <CampoPassword id="password-temporal"
                        autoComplete="new-password"
                        value={password}
                        onChange={(e) => { setPassword(e.target.value); }}
                        className="mt-1 block w-full rounded-md border border-ui-border bg-surface-main py-2 px-3"
                    />
                </div>
                {password !== '' && problema && <p role="alert" className="text-xs text-red-500">{problema}</p>}
                <div className="flex justify-end gap-2">
                    <button type="button" onClick={onClose} className="rounded-md border border-ui-border px-4 py-2">Cancelar</button>
                    <button
                        type="button"
                        onClick={() => { restablecer.mutate(); }}
                        disabled={problema !== null || restablecer.isPending}
                        className="rounded-md bg-brand-primary px-4 py-2 font-medium text-white disabled:opacity-60"
                    >
                        Restablecer
                    </button>
                </div>
            </div>
        </ModalShell>
    );
};
