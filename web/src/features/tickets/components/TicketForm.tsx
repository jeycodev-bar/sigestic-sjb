// // web/src/features/tickets/components/TicketForm.tsx
// import { useEffect } from 'react';
// import { useForm, useWatch } from 'react-hook-form';
// import { zodResolver } from '@hookform/resolvers/zod';
// import { z } from 'zod';
// import {
//     Loader2, AlertCircle, CheckCircle2,
//     MonitorSmartphone, Info,
// } from 'lucide-react';
// import {
//     useAreas,
//     useCategoriasProblema,
//     useMisActivos,
// } from '../../catalogos/hooks/useCatalogos';
// import { useCreateTicket } from '../hooks/useTickets';

// // ── Schema ────────────────────────────────────────────────────────────────────
// const ticketSchema = z.object({
//     titulo: z.string().min(5, 'El título debe tener al menos 5 caracteres').max(100),
//     descripcion: z.string().min(10, 'Por favor detalla más el problema'),
//     prioridad: z.enum(['BAJA', 'MEDIA', 'ALTA', 'CRITICA'], {
//         message: 'Selecciona una prioridad',
//     }),
//     categoria_id: z.string().min(1, 'Selecciona una categoría'),
//     area_id: z.string().min(1, 'Selecciona tu área'),
//     activo_id: z.string().optional(),
// });

// type TicketFormInputs = z.infer<typeof ticketSchema>;

// // ── Props — el padre calcula los defaults, el formulario solo los usa ─────────
// interface Props {
//     defaultAreaId?: string; // area_id del usuario autenticado
//     defaultActivoId?: string; // id del activo asignado al usuario, o ''
//     onSuccessCallback?: () => void;
// }

// // ── Sub-componente: label con tooltip informativo ─────────────────────────────
// // Reemplaza los hints de texto que rompían el grid.
// // El ícono ⓘ aparece junto al label — ocupa cero espacio vertical.
// const LabelConTooltip = ({
//     htmlFor,
//     requerido = false,
//     children,
//     tooltip,
// }: {
//     htmlFor?: string;
//     requerido?: boolean;
//     children: React.ReactNode;
//     tooltip?: string;
// }) => (
//     <label
//         htmlFor={htmlFor}
//         className="flex items-center gap-1.5 text-sm font-medium text-gray-700 mb-1"
//     >
//         {children}
//         {requerido && <span className="text-red-500">*</span>}
//         {tooltip && (
//             <span
//                 title={tooltip}
//                 className="ml-0.5 text-gray-400 hover:text-blue-500 cursor-help transition-colors"
//                 aria-label={tooltip}
//             >
//                 <Info className="h-3.5 w-3.5" />
//             </span>
//         )}
//     </label>
// );

// // ── Componente principal ──────────────────────────────────────────────────────
// export const TicketForm = ({
//     defaultAreaId = '',
//     defaultActivoId = '',
//     onSuccessCallback,
// }: Props) => {
//     // El formulario NO conoce al usuario — esa responsabilidad está en el padre.
//     // Solo usa los catálogos necesarios para renderizar las opciones.
//     const { data: areas, isLoading: loadingAreas } = useAreas();
//     const { data: categorias, isLoading: loadingCat } = useCategoriasProblema();
//     const { data: activos, isLoading: loadingActivos } = useMisActivos();

//     const createTicket = useCreateTicket();

//     const {
//         register,
//         handleSubmit,
//         formState: { errors },
//         reset,
//         setValue,
//         control,
//     } = useForm<TicketFormInputs>({
//         resolver: zodResolver(ticketSchema),
//         // Los defaults calculados por el padre se aplican en el constructor —
//         // antes del primer render, sin depender del timing de los efectos.
//         defaultValues: {
//             titulo: '',
//             descripcion: '',
//             categoria_id: '',
//             area_id: defaultAreaId,
//             activo_id: defaultActivoId,
//             prioridad: undefined,
//         },
//     });

//     // ── Prioridad sugerida por categoría ──────────────────────────────────────
//     // Único efecto que queda: reacción a la interacción del usuario,
//     // no a datos del contexto de autenticación.
//     const categoriaSeleccionada = useWatch({ control, name: 'categoria_id' });

//     useEffect(() => {
//         if (!categoriaSeleccionada || !categorias) return;
//         const categoria = categorias.find((c) => c.id === categoriaSeleccionada);
//         if (categoria?.prioridad_sugerida) {
//             setValue(
//                 'prioridad',
//                 categoria.prioridad_sugerida as TicketFormInputs['prioridad'],
//                 { shouldValidate: false }
//             );
//         }
//     }, [categoriaSeleccionada, categorias, setValue]);

//     const categoriaConSugerencia = categorias?.find(
//         (c) => c.id === categoriaSeleccionada
//     )?.prioridad_sugerida;

//     // ── Submit ────────────────────────────────────────────────────────────────
//     const onSubmit = (data: TicketFormInputs) => {
//         createTicket.mutate(
//             {
//                 ...data,
//                 activo_id: data.activo_id === '' ? undefined : data.activo_id,
//             },
//             {
//                 onSuccess: () => {
//                     reset();
//                     onSuccessCallback?.();
//                 },
//             }
//         );
//     };

//     if (loadingAreas || loadingCat || loadingActivos) {
//         return (
//             <div className="flex justify-center p-8">
//                 <Loader2 className="animate-spin text-blue-600 h-8 w-8" />
//             </div>
//         );
//     }

//     // ── Render ────────────────────────────────────────────────────────────────
//     return (
//         <form
//             onSubmit={handleSubmit(onSubmit)}
//             className="space-y-6 bg-white p-6 rounded-xl border border-gray-200"
//         >
//             <div>
//                 <h3 className="text-lg font-medium text-gray-900">
//                     Registrar Nuevo Ticket
//                 </h3>
//                 <p className="text-sm text-gray-500">
//                     Reporta una incidencia o solicita soporte técnico.
//                 </p>
//             </div>

//             {createTicket.isError && (
//                 <div className="flex items-center gap-2 p-3 text-sm text-red-700 bg-red-50 rounded-md border border-red-200">
//                     <AlertCircle className="w-5 h-5 flex-shrink-0" />
//                     <p>
//                         {createTicket.error instanceof Error
//                             ? createTicket.error.message
//                             : 'Error al crear el ticket'}
//                     </p>
//                 </div>
//             )}

//             {createTicket.isSuccess && (
//                 <div className="flex items-center gap-2 p-3 text-sm text-green-700 bg-green-50 rounded-md border border-green-200">
//                     <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
//                     <p>Ticket registrado correctamente. Nuestro equipo lo revisará pronto.</p>
//                 </div>
//             )}

//             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

//                 {/* Título */}
//                 <div className="col-span-1 md:col-span-2">
//                     <LabelConTooltip requerido>
//                         Título breve
//                     </LabelConTooltip>
//                     <input
//                         {...register('titulo')}
//                         placeholder="Ej. No enciende mi monitor"
//                         className={`block w-full rounded-md border ${errors.titulo ? 'border-red-500' : 'border-gray-300'
//                             } py-2 px-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500`}
//                     />
//                     {errors.titulo && (
//                         <p className="mt-1 text-xs text-red-500">{errors.titulo.message}</p>
//                     )}
//                 </div>

//                 {/* Área solicitante */}
//                 <div>
//                     <LabelConTooltip
//                         requerido
//                         tooltip={
//                             defaultAreaId
//                                 ? 'Pre-seleccionada según tu perfil. Puedes cambiarla si el problema es en otra área.'
//                                 : 'Selecciona el área desde donde reportas la incidencia.'
//                         }
//                     >
//                         Área solicitante
//                     </LabelConTooltip>
//                     <select
//                         {...register('area_id')}
//                         className={`block w-full rounded-md border ${errors.area_id ? 'border-red-500' : 'border-gray-300'
//                             } py-2 px-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500`}
//                     >
//                         <option value="">Seleccione su área...</option>
//                         {areas?.map((a) => (
//                             <option key={a.id} value={a.id}>{a.nombre}</option>
//                         ))}
//                     </select>
//                     {errors.area_id && (
//                         <p className="mt-1 text-xs text-red-500">{errors.area_id.message}</p>
//                     )}
//                 </div>

//                 {/* Categoría del problema */}
//                 <div>
//                     <LabelConTooltip
//                         requerido
//                         tooltip="La categoría ayuda al técnico a prepararse antes de atender tu ticket."
//                     >
//                         Categoría del problema
//                     </LabelConTooltip>
//                     <select
//                         {...register('categoria_id')}
//                         className={`block w-full rounded-md border ${errors.categoria_id ? 'border-red-500' : 'border-gray-300'
//                             } py-2 px-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500`}
//                     >
//                         <option value="">Seleccione una categoría...</option>
//                         {categorias?.map((c) => (
//                             <option key={c.id} value={c.id}>{c.nombre}</option>
//                         ))}
//                     </select>
//                     {errors.categoria_id && (
//                         <p className="mt-1 text-xs text-red-500">{errors.categoria_id.message}</p>
//                     )}
//                 </div>

//                 {/* Prioridad */}
//                 <div>
//                     <LabelConTooltip
//                         requerido
//                         tooltip={
//                             categoriaConSugerencia
//                                 ? `Sugerida por la categoría seleccionada. Ajústala si la urgencia real es diferente.`
//                                 : 'Selecciona la urgencia real del problema para que el técnico priorice correctamente.'
//                         }
//                     >
//                         Prioridad
//                     </LabelConTooltip>
//                     <select
//                         {...register('prioridad')}
//                         className={`block w-full rounded-md border ${errors.prioridad ? 'border-red-500' : 'border-gray-300'
//                             } py-2 px-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500`}
//                     >
//                         <option value="">Seleccione prioridad...</option>
//                         <option value="BAJA">🟢 Baja — no interrumpe el trabajo</option>
//                         <option value="MEDIA">🟡 Media — dificulta el trabajo</option>
//                         <option value="ALTA">🟠 Alta — impide trabajar</option>
//                         <option value="CRITICA">🔴 Crítica — paraliza el área</option>
//                     </select>
//                     {errors.prioridad && (
//                         <p className="mt-1 text-xs text-red-500">{errors.prioridad.message}</p>
//                     )}
//                 </div>

//                 {/* Equipo involucrado */}
//                 <div className="col-span-1 md:col-span-2">
//                     <LabelConTooltip
//                         tooltip={
//                             defaultActivoId
//                                 ? 'Se pre-seleccionó el equipo asignado a ti. Cámbialo si el problema es con otro equipo.'
//                                 : 'Solo se muestran equipos operativos de tu área. Si no aparece el tuyo, el técnico lo identificará.'
//                         }
//                     >
//                         <MonitorSmartphone className="h-4 w-4 text-gray-500" />
//                         Equipo involucrado
//                         <span className="ml-1 text-xs font-normal text-gray-400">
//                             (Opcional)
//                         </span>
//                     </LabelConTooltip>
//                     <select
//                         {...register('activo_id')}
//                         className="block w-full rounded-md border border-gray-300 py-2 px-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
//                     >
//                         <option value="">Ninguno — el técnico lo identificará</option>
//                         {activos?.map((activo) => (
//                             <option key={activo.id} value={activo.id}>
//                                 [{activo.codigo_patrimonial}] {activo.marca} {activo.modelo}
//                             </option>
//                         ))}
//                     </select>
//                     {activos?.length === 0 && (
//                         <p className="mt-1.5 text-xs text-amber-600 flex items-center gap-1">
//                             <Info className="h-3 w-3 flex-shrink-0" />
//                             No hay equipos operativos registrados en tu área.
//                         </p>
//                     )}
//                 </div>

//                 {/* Descripción */}
//                 <div className="col-span-1 md:col-span-2">
//                     <LabelConTooltip
//                         requerido
//                         tooltip="Cuanto más detalle des, más rápido podrá resolverlo el técnico."
//                     >
//                         Descripción detallada
//                     </LabelConTooltip>
//                     <textarea
//                         {...register('descripcion')}
//                         rows={4}
//                         placeholder="Detalla qué estabas haciendo, qué falló y desde cuándo ocurre..."
//                         className={`block w-full rounded-md border ${errors.descripcion ? 'border-red-500' : 'border-gray-300'
//                             } py-2 px-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none`}
//                     />
//                     {errors.descripcion && (
//                         <p className="mt-1 text-xs text-red-500">{errors.descripcion.message}</p>
//                     )}
//                 </div>
//             </div>

//             <div className="flex justify-end">
//                 <button
//                     type="submit"
//                     disabled={createTicket.isPending}
//                     className="flex items-center gap-2 rounded-md bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-70 disabled:cursor-not-allowed transition-colors"
//                 >
//                     {createTicket.isPending ? (
//                         <>
//                             <Loader2 className="h-4 w-4 animate-spin" />
//                             Guardando...
//                         </>
//                     ) : (
//                         'Crear Ticket'
//                     )}
//                 </button>
//             </div>
//         </form>
//     );
// };







// web/src/features/tickets/components/TicketForm.tsx
import { useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
    Loader2, AlertCircle, CheckCircle2, MonitorSmartphone, Info
} from 'lucide-react';
import {
    useAreas,
    useCategoriasProblema,
    useMisActivos,
} from '../../catalogos/hooks/useCatalogos';
import { useCreateTicket } from '../hooks/useTickets';
import { LabelConTooltip } from '../../../components/ui/LabelConTooltip';

// ── Schema ────────────────────────────────────────────────────────────────────
const ticketSchema = z.object({
    titulo: z.string().min(5, 'El título debe tener al menos 5 caracteres').max(100),
    descripcion: z.string().min(10, 'Por favor detalla más el problema'),
    prioridad: z.enum(['BAJA', 'MEDIA', 'ALTA', 'CRITICA'], {
        message: 'Selecciona una prioridad',
    }),
    categoria_id: z.string().min(1, 'Selecciona una categoría'),
    area_id: z.string().min(1, 'Selecciona tu área'),
    activo_id: z.string().optional(),
});

type TicketFormInputs = z.infer<typeof ticketSchema>;

// ── Props ─────────────────────────────────────────────────────────────────────
interface Props {
    defaultAreaId?: string;
    defaultActivoId?: string;
    onSuccessCallback?: () => void;
}

// ── Helper: clases del input según estado de error ───────────────────────────
// Centralizado para no repetir el template string en cada campo
const inputClass = (hasError: boolean) =>
    `block w-full rounded-md border ${hasError ? 'border-red-500' : 'border-gray-300'
    } py-2 px-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500`;

// ── Componente ────────────────────────────────────────────────────────────────
export const TicketForm = ({
    defaultAreaId = '',
    defaultActivoId = '',
    onSuccessCallback,
}: Props) => {
    const { data: areas, isLoading: loadingAreas } = useAreas();
    const { data: categorias, isLoading: loadingCat } = useCategoriasProblema();
    const { data: activos, isLoading: loadingActivos } = useMisActivos();

    const createTicket = useCreateTicket();

    const {
        register,
        handleSubmit,
        formState: { errors },
        reset,
        setValue,
        control,
    } = useForm<TicketFormInputs>({
        resolver: zodResolver(ticketSchema),
        defaultValues: {
            titulo: '',
            descripcion: '',
            categoria_id: '',
            area_id: defaultAreaId,
            activo_id: defaultActivoId,
            prioridad: undefined,
        },
    });

    // ── Pre-relleno de prioridad sugerida por categoría ───────────────────────
    const categoriaSeleccionada = useWatch({ control, name: 'categoria_id' });

    useEffect(() => {
        if (!categoriaSeleccionada || !categorias) return;
        const categoria = categorias.find((c) => c.id === categoriaSeleccionada);
        if (categoria?.prioridad_sugerida) {
            setValue(
                'prioridad',
                categoria.prioridad_sugerida as TicketFormInputs['prioridad'],
                { shouldValidate: false }
            );
        }
    }, [categoriaSeleccionada, categorias, setValue]);

    const categoriaConSugerencia = categorias?.find(
        (c) => c.id === categoriaSeleccionada
    )?.prioridad_sugerida;

    // ── Submit ────────────────────────────────────────────────────────────────
    const onSubmit = (data: TicketFormInputs) => {
        createTicket.mutate(
            {
                ...data,
                activo_id: data.activo_id === '' ? undefined : data.activo_id,
            },
            {
                onSuccess: () => {
                    reset();
                    onSuccessCallback?.();
                },
            }
        );
    };

    // ── Estado de carga de catálogos ──────────────────────────────────────────
    if (loadingAreas || loadingCat || loadingActivos) {
        return (
            <div className="flex justify-center p-8">
                <Loader2 className="animate-spin text-blue-600 h-8 w-8" />
            </div>
        );
    }

    // ── Render ────────────────────────────────────────────────────────────────
    return (
        <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-6 bg-white p-6 rounded-xl border border-gray-200"
        >
            {/* Encabezado */}
            <div>
                <h3 className="text-lg font-medium text-gray-900">
                    Registrar Nuevo Ticket
                </h3>
                <p className="text-sm text-gray-500">
                    Reporta una incidencia o solicita soporte técnico.
                </p>
            </div>

            {/* Feedback global de error */}
            {createTicket.isError && (
                <div className="flex items-center gap-2 p-3 text-sm text-red-700 bg-red-50 rounded-md border border-red-200">
                    <AlertCircle className="w-5 h-5 flex-shrink-0" />
                    <p>
                        {createTicket.error instanceof Error
                            ? createTicket.error.message
                            : 'Error al crear el ticket'}
                    </p>
                </div>
            )}

            {/* Feedback global de éxito */}
            {createTicket.isSuccess && (
                <div className="flex items-center gap-2 p-3 text-sm text-green-700 bg-green-50 rounded-md border border-green-200">
                    <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                    <p>Ticket registrado correctamente. Nuestro equipo lo revisará pronto.</p>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                {/* Título */}
                <div className="col-span-1 md:col-span-2">
                    <LabelConTooltip
                        htmlFor="titulo"
                        requerido
                        tooltip="Resume el problema en una frase corta. Ej: «No enciende mi monitor»."
                    >
                        Título breve
                    </LabelConTooltip>
                    <input
                        id="titulo"
                        {...register('titulo')}
                        placeholder="Ej. No enciende mi monitor"
                        className={inputClass(!!errors.titulo)}
                    />
                    {errors.titulo && (
                        <p className="mt-1 text-xs text-red-500">{errors.titulo.message}</p>
                    )}
                </div>

                {/* Área solicitante */}
                <div>
                    <LabelConTooltip
                        htmlFor="area_id"
                        requerido
                        tooltip={
                            defaultAreaId
                                ? 'Pre-seleccionada según tu perfil. Puedes cambiarla si el problema ocurre en otra área.'
                                : 'Selecciona el área desde donde reportas la incidencia.'
                        }
                    >
                        Área solicitante
                    </LabelConTooltip>
                    <select
                        id="area_id"
                        {...register('area_id')}
                        className={inputClass(!!errors.area_id)}
                    >
                        <option value="">Seleccione su área...</option>
                        {areas?.map((a) => (
                            <option key={a.id} value={a.id}>{a.nombre}</option>
                        ))}
                    </select>
                    {errors.area_id && (
                        <p className="mt-1 text-xs text-red-500">{errors.area_id.message}</p>
                    )}
                </div>

                {/* Categoría del problema */}
                <div>
                    <LabelConTooltip
                        htmlFor="categoria_id"
                        requerido
                        tooltip="La categoría ayuda al técnico a prepararse antes de atender tu ticket."
                    >
                        Categoría del problema
                    </LabelConTooltip>
                    <select
                        id="categoria_id"
                        {...register('categoria_id')}
                        className={inputClass(!!errors.categoria_id)}
                    >
                        <option value="">Seleccione una categoría...</option>
                        {categorias?.map((c) => (
                            <option key={c.id} value={c.id}>{c.nombre}</option>
                        ))}
                    </select>
                    {errors.categoria_id && (
                        <p className="mt-1 text-xs text-red-500">{errors.categoria_id.message}</p>
                    )}
                </div>

                {/* Prioridad */}
                <div>
                    <LabelConTooltip
                        htmlFor="prioridad"
                        requerido
                        tooltip={
                            categoriaConSugerencia
                                ? 'Sugerida por la categoría seleccionada. Ajústala si la urgencia real es diferente.'
                                : 'Selecciona la urgencia real del problema para que el técnico priorice correctamente.'
                        }
                    >
                        Prioridad del problema
                    </LabelConTooltip>
                    <select
                        id="prioridad"
                        {...register('prioridad')}
                        className={inputClass(!!errors.prioridad)}
                    >
                        <option value="">Seleccione prioridad...</option>
                        <option value="BAJA">🟢 Baja — no interrumpe el trabajo</option>
                        <option value="MEDIA">🟡 Media — dificulta el trabajo</option>
                        <option value="ALTA">🟠 Alta — impide trabajar</option>
                        <option value="CRITICA">🔴 Crítica — paraliza el área</option>
                    </select>
                    {errors.prioridad && (
                        <p className="mt-1 text-xs text-red-500">{errors.prioridad.message}</p>
                    )}
                </div>

                {/* Equipo involucrado */}
                <div className="col-span-1 md:col-span-2">
                    <LabelConTooltip
                        htmlFor="activo_id"
                        tooltip={
                            defaultActivoId
                                ? 'Se pre-seleccionó el equipo asignado a ti. Cámbialo si el problema es con otro equipo.'
                                : 'Solo se muestran equipos operativos de tu área. Si no aparece el tuyo, el técnico lo identificará.'
                        }
                    >
                        <MonitorSmartphone className="h-4 w-4 text-gray-500" />
                        Equipo involucrado
                        <span className="ml-1 text-xs font-normal text-gray-400">
                            (Opcional)
                        </span>
                    </LabelConTooltip>
                    <select
                        id="activo_id"
                        {...register('activo_id')}
                        className={inputClass(false)}
                    >
                        <option value="">Ninguno — el técnico lo identificará</option>
                        {activos?.map((activo) => (
                            <option key={activo.id} value={activo.id}>
                                [{activo.codigo_patrimonial}] {activo.marca} {activo.modelo}
                            </option>
                        ))}
                    </select>
                    {activos?.length === 0 && (
                        <p className="mt-1.5 text-xs text-amber-600 flex items-center gap-1">
                            <Info className="h-3 w-3 flex-shrink-0" />
                            No hay equipos operativos registrados en tu área.
                        </p>
                    )}
                </div>

                {/* Descripción detallada */}
                <div className="col-span-1 md:col-span-2">
                    <LabelConTooltip
                        htmlFor="descripcion"
                        requerido
                        tooltip="Cuanto más detalle des, más rápido podrá resolverlo el técnico. Incluye qué estabas haciendo y desde cuándo ocurre."
                    >
                        Descripción detallada
                    </LabelConTooltip>
                    <textarea
                        id="descripcion"
                        {...register('descripcion')}
                        rows={4}
                        placeholder="Detalla qué estabas haciendo, qué falló y desde cuándo ocurre..."
                        className={`${inputClass(!!errors.descripcion)} resize-none`}
                    />
                    {errors.descripcion && (
                        <p className="mt-1 text-xs text-red-500">{errors.descripcion.message}</p>
                    )}
                </div>
            </div>

            {/* Submit */}
            <div className="flex justify-end">
                <button
                    type="submit"
                    disabled={createTicket.isPending}
                    className="flex items-center gap-2 rounded-md bg-blue-600 px-6 py-2 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-70 disabled:cursor-not-allowed transition-colors"
                >
                    {createTicket.isPending ? (
                        <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Guardando...
                        </>
                    ) : (
                        'Crear Ticket'
                    )}
                </button>
            </div>
        </form>
    );
};