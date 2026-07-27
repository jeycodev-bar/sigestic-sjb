// web/src/features/usuarios/components/UsuarioFormModal.tsx
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, X } from 'lucide-react';
import { useCrearUsuario } from '../hooks/useUsuarios';
import { useAreas } from '../../catalogos/hooks/useCatalogos';

const usuarioSchema = z.object({
    nombre: z.string().min(2, 'Mínimo 2 caracteres').max(100),
    email: z.string().email('Correo inválido'),
    password: z.string().min(8, 'Mínimo 8 caracteres'),
    rol: z.enum(['SOLICITANTE', 'TECNICO', 'ADMINISTRADOR']),
    area_id: z.string().optional(),
});

type FormValues = z.infer<typeof usuarioSchema>;

interface Props {
    isOpen: boolean;
    onClose: () => void;
}

// 1. EXTRAÍDO: Previene la re-creación de variables puras en cada render
const ROL_DESCRIPCION: Record<string, string> = {
    SOLICITANTE: 'Puede crear y consultar sus propios tickets',
    TECNICO: 'Gestiona tickets e inventario TIC',
    ADMINISTRADOR: 'Acceso total al sistema y reportes',
};

// 2. EXTRAÍDO: Las funciones utilitarias puras deben vivir fuera del componente
const getInputClass = (hasError: boolean) =>
    `mt-1 block w-full rounded-md border ${hasError ? 'border-red-500' : 'border-gray-300'
    } py-2 px-3 text-sm focus:ring-blue-500 focus:border-blue-500`;

export const UsuarioFormModal = ({ isOpen, onClose }: Props) => {
    const crearUsuario = useCrearUsuario();
    const { data: areas = [] } = useAreas();

    // 3. CAMBIO: Extraemos 'control' en lugar de 'watch'
    const {
        register,
        handleSubmit,
        control,
        formState: { errors },
        reset
    } = useForm<FormValues>({
        resolver: zodResolver(usuarioSchema),
        defaultValues: { rol: 'SOLICITANTE' },
    });

    // 4. SOLUCIÓN AL COMPILER: Usamos useWatch, que es seguro para la memorización de React.
    // Además, debe llamarse ANTES del return temprano para respetar las reglas de los hooks.
    const rolSeleccionado = useWatch({
        control,
        name: 'rol',
    });

    if (!isOpen) return null;

    const onSubmit = (data: FormValues) => {
        crearUsuario.mutate(
            {
                nombre: data.nombre,
                email: data.email,
                password: data.password,
                rol: data.rol,
                area_id: data.area_id || undefined,
            },
            { onSuccess: () => { reset(); onClose(); } }
        );
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg">
                <div className="flex justify-between items-center p-5 border-b">
                    <h3 className="text-lg font-semibold text-gray-900">
                        Registrar Nuevo Usuario
                    </h3>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit(onSubmit)} className="p-5 space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700">
                            Nombre completo <span className="text-red-500">*</span>
                        </label>
                        <input
                            {...register('nombre')}
                            placeholder="Ej. Juan Pérez García"
                            className={getInputClass(!!errors.nombre)}
                        />
                        {errors.nombre && (
                            <p className="mt-1 text-xs text-red-500">{errors.nombre.message}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700">
                            Correo electrónico <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="email"
                            {...register('email')}
                            placeholder="usuario@municipalidadsjb.gob.pe"
                            className={getInputClass(!!errors.email)}
                        />
                        {errors.email && (
                            <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700">
                            Contraseña temporal <span className="text-red-500">*</span>
                        </label>
                        <input
                            type="password"
                            {...register('password')}
                            placeholder="Mínimo 8 caracteres"
                            className={getInputClass(!!errors.password)}
                        />
                        {errors.password && (
                            <p className="mt-1 text-xs text-red-500">{errors.password.message}</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700">
                            Rol <span className="text-red-500">*</span>
                        </label>
                        <select {...register('rol')} className={getInputClass(false)}>
                            <option value="SOLICITANTE">Solicitante</option>
                            <option value="TECNICO">Técnico TIC</option>
                            <option value="ADMINISTRADOR">Administrador</option>
                        </select>
                        {rolSeleccionado && (
                            <p className="mt-1 text-xs text-gray-500">
                                {ROL_DESCRIPCION[rolSeleccionado]}
                            </p>
                        )}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-700">
                            Área de trabajo
                        </label>
                        <select {...register('area_id')} className={getInputClass(false)}>
                            <option value="">Sin área asignada</option>
                            {areas.map((a) => (
                                <option key={a.id} value={a.id}>{a.nombre}</option>
                            ))}
                        </select>
                    </div>

                    <div className="flex justify-end gap-3 pt-2 border-t">
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={crearUsuario.isPending}
                            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={crearUsuario.isPending}
                            className="flex items-center px-5 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-70"
                        >
                            {crearUsuario.isPending && (
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                            )}
                            Registrar usuario
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};