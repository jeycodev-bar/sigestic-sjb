// web/src/features/tickets/components/TicketForm.tsx
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { Loader2, AlertCircle, CheckCircle2, MonitorSmartphone, Info } from 'lucide-react';
import {
    useActivosPorArea,
    useActivosSelector,
    useAreas,
    useCategoriasProblema,
    useMisActivos,
    useServicios,
} from '../../catalogos/hooks/useCatalogos';
import { useAuth } from '../../../hooks/useAuth';
import { api } from '../../../config/axios';
import type { ApiResponse } from '../../../types';
import { OPCIONES_IMPACTO, OPCIONES_URGENCIA } from '../utils/clasificacion';
import { useCreateTicket } from '../hooks/useTickets';
import { LabelConTooltip } from '../../../components/ui/LabelConTooltip';

import { CampoTextoConContador } from '../../../components/ui/CampoTextoConContador';
import { FormActions } from '../../../components/ui/FormActions';

const MAX_DESCRIPCION = 2000;

const ticketSchema = z
    .object({
        titulo: z.string().min(5, 'El título debe tener al menos 5 caracteres').max(100),
        descripcion: z.string().min(10, 'Por favor detalla más el problema').max(MAX_DESCRIPCION, `Máximo ${MAX_DESCRIPCION} caracteres`),
        tipo: z.enum(['INCIDENTE', 'SOLICITUD']),
        impacto: z.enum(['', 'ALTO', 'MEDIO', 'BAJO']),
        urgencia: z.enum(['', 'ALTA', 'MEDIA', 'BAJA']),
        categoria_id: z.string(),
        servicio_id: z.string(),
        activo_id: z.string(),
        solicitante_id: z.string(),
        area_id: z.string(),
        canal: z.enum(['WEB', 'TELEFONO', 'PRESENCIAL']),
    })
    .superRefine((datos, ctx) => {
        if (datos.tipo === 'SOLICITUD') {
            if (!datos.servicio_id) ctx.addIssue({ code: 'custom', path: ['servicio_id'], message: 'Elige un servicio' });
            return;
        }
        if (!datos.categoria_id) ctx.addIssue({ code: 'custom', path: ['categoria_id'], message: 'Selecciona una categoría' });
        if (!datos.impacto) ctx.addIssue({ code: 'custom', path: ['impacto'], message: 'Indica a quién afecta' });
        if (!datos.urgencia) ctx.addIssue({ code: 'custom', path: ['urgencia'], message: 'Indica cuánto te afecta' });
    });

type TicketFormInputs = z.infer<typeof ticketSchema>;

interface PersonaSelector {
    id: string;
    nombre: string;
    area_id: string | null;
}

interface Props {
    defaultActivoId?: string;
    onSuccessCallback?: () => void;
    onCancel?: () => void;
}

const inputClass = (hasError: boolean) =>
    `block w-full rounded-md border ${hasError ? 'border-red-500' : 'border-ui-border'
    } bg-surface-main text-text-main py-2 px-3 text-sm focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-colors`;

export const TicketForm = ({ defaultActivoId = '', onSuccessCallback, onCancel }: Props) => {
    const { user } = useAuth();
    const esPersonal = user?.rol === 'TECNICO' || user?.rol === 'ADMINISTRADOR';

    const { data: areas, isLoading: loadingAreas } = useAreas();
    const { data: categorias, isLoading: loadingCat } = useCategoriasProblema();
    const { data: misActivos, isLoading: loadingActivos } = useMisActivos();
    const { data: todosLosActivos = [] } = useActivosSelector(esPersonal);
    const { data: personas = [] } = useQuery({
        queryKey: ['usuarios-para-asignar'],
        queryFn: async () => (await api.get<ApiResponse<PersonaSelector[]>>('/usuarios/para-asignar')).data.data,
        enabled: esPersonal,
        staleTime: 1000 * 60 * 5,
    });

    const { data: servicios = [] } = useServicios();
    const createTicket = useCreateTicket();

    const { register, handleSubmit, formState: { errors }, reset, setValue, control } =
        useForm<TicketFormInputs>({
            resolver: zodResolver(ticketSchema),
            defaultValues: {
                titulo: '',
                descripcion: '',
                tipo: 'INCIDENTE',
                impacto: '',
                urgencia: '',
                categoria_id: '',
                servicio_id: '',
                activo_id: defaultActivoId,
                solicitante_id: '',
                area_id: '',
                canal: 'WEB',
            },
        });

    const tipo = useWatch({ control, name: 'tipo' });
    const solicitanteId = useWatch({ control, name: 'solicitante_id' });
    const areaElegida = useWatch({ control, name: 'area_id' });
    const descripcionActual = useWatch({ control, name: 'descripcion' });

    // El área sale de la cuenta del solicitante; solo se pide si no tiene una
    const persona = personas.find((p) => p.id === solicitanteId);
    const areaDeCuenta = solicitanteId ? persona?.area_id : user?.area_id;
    const pedirArea = esPersonal && !areaDeCuenta;

    const activosDelArea = useActivosPorArea(todosLosActivos, areaDeCuenta ?? areaElegida);
    const activos = esPersonal ? activosDelArea : misActivos;

    const onSubmit = (data: TicketFormInputs) => {
        const esIncidente = data.tipo === 'INCIDENTE';
        createTicket.mutate(
            {
                titulo: data.titulo,
                descripcion: data.descripcion,
                tipo: data.tipo,
                ...(esIncidente ? { categoria_id: data.categoria_id } : { servicio_id: data.servicio_id }),
                ...(esIncidente && data.impacto && { impacto: data.impacto }),
                ...(esIncidente && data.urgencia && { urgencia: data.urgencia }),
                ...(data.activo_id && { activo_id: data.activo_id }),
                ...(esPersonal && {
                    canal: data.canal,
                    ...(data.solicitante_id && { solicitante_id: data.solicitante_id }),
                    ...(pedirArea && data.area_id && { area_id: data.area_id }),
                }),
            },
            { onSuccess: () => { reset(); onSuccessCallback?.(); } }
        );
    };

    // Cancelar descarta el borrador: si el contenedor mantiene el form montado,
    // no debe reaparecer con datos a medias ni con el error de un intento anterior.
    const handleCancel = () => {
        reset();
        createTicket.reset();
        onCancel?.();
    };

    if (loadingAreas || loadingCat || loadingActivos) {
        return (
            <div className="flex justify-center p-8">
                <Loader2 className="animate-spin text-brand-primary h-8 w-8" />
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 p-6">
            <p className="text-sm text-text-muted">Reporta una incidencia o solicita soporte técnico.</p>

            {createTicket.isError && (
                <div className="flex items-center gap-2 p-3 text-sm text-rose-700 dark:text-rose-400 bg-rose-500/5 rounded-md border border-rose-500/20">
                    <AlertCircle className="w-5 h-5 flex-shrink-0" />
                    <p>{createTicket.error instanceof Error ? createTicket.error.message : 'Error al crear el ticket'}</p>
                </div>
            )}

            {createTicket.isSuccess && (
                <div className="flex items-center gap-2 p-3 text-sm text-emerald-700 dark:text-emerald-400 bg-emerald-500/5 rounded-md border border-emerald-500/20">
                    <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                    <p>Ticket registrado correctamente. Nuestro equipo lo revisará pronto.</p>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="col-span-1 md:col-span-2">
                    <LabelConTooltip htmlFor="titulo" requerido tooltip="Resume el problema en una frase corta. Ej: «No enciende mi monitor».">
                        Título breve
                    </LabelConTooltip>
                    <input id="titulo" {...register('titulo')} placeholder="Ej. No enciende mi monitor" className={inputClass(!!errors.titulo)} />
                    {errors.titulo && <p className="mt-1 text-xs text-red-500">{errors.titulo.message}</p>}
                </div>

                {esPersonal && (
                    <>
                <div>
                    <LabelConTooltip htmlFor="solicitante_id" requerido tooltip="Déjalo en «Yo mismo» si el ticket es tuyo.">
                        Solicitante
                    </LabelConTooltip>
                    <select id="solicitante_id" {...register('solicitante_id', { onChange: () => { setValue('activo_id', ''); setValue('area_id', ''); } })} className={inputClass(!!errors.solicitante_id)}>
                        <option value="">Yo mismo</option>
                        {personas.filter((p) => p.id !== user.id).map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
                    </select>
                    {errors.solicitante_id && <p className="mt-1 text-xs text-red-500">{errors.solicitante_id.message}</p>}
                </div>
                <div>
                    <LabelConTooltip htmlFor="canal" requerido tooltip="Cómo llegó el pedido.">
                        Medio de reporte
                    </LabelConTooltip>
                    <select id="canal" {...register('canal')} className={inputClass(!!errors.canal)}>
                        <option value="WEB">Web</option>
                        <option value="TELEFONO">Teléfono</option>
                        <option value="PRESENCIAL">Presencial</option>
                    </select>
                    {errors.canal && <p className="mt-1 text-xs text-red-500">{errors.canal.message}</p>}
                </div>
                    </>
                )}

                {pedirArea && (
                <div>
                    <LabelConTooltip htmlFor="area_id" requerido tooltip="La cuenta no tiene un área asignada.">
                        Área solicitante
                    </LabelConTooltip>
                    <select id="area_id" {...register('area_id')} className={inputClass(!!errors.area_id)}>
                        <option value="">Seleccione el área...</option>
                        {areas?.map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}
                    </select>
                    {errors.area_id && <p className="mt-1 text-xs text-red-500">{errors.area_id.message}</p>}
                </div>
                )}

                <div>
                    <LabelConTooltip htmlFor="tipo" requerido tooltip="Un incidente es algo que dejó de funcionar. Una solicitud es un pedido.">
                        ¿Qué necesitas?
                    </LabelConTooltip>
                    <select id="tipo" {...register('tipo')} className={inputClass(!!errors.tipo)}>
                        <option value="INCIDENTE">Reportar una falla (incidente)</option>
                        <option value="SOLICITUD">Pedir un servicio (solicitud)</option>
                    </select>
                    {errors.tipo && <p className="mt-1 text-xs text-red-500">{errors.tipo.message}</p>}
                </div>

                {tipo === 'INCIDENTE' ? (
                <div>
                    <LabelConTooltip htmlFor="categoria_id" requerido tooltip="La categoría ayuda al técnico a prepararse.">
                        Categoría
                    </LabelConTooltip>
                    <select id="categoria_id" {...register('categoria_id')} className={inputClass(!!errors.categoria_id)}>
                        <option value="">Seleccione una categoría...</option>
                        {categorias?.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                    </select>
                    {errors.categoria_id && <p className="mt-1 text-xs text-red-500">{errors.categoria_id.message}</p>}
                </div>
                ) : (
                <div>
                    <LabelConTooltip htmlFor="servicio_id" requerido tooltip="El servicio define la categoría y la prioridad.">
                        Servicio
                    </LabelConTooltip>
                    <select id="servicio_id" {...register('servicio_id')} className={inputClass(!!errors.servicio_id)}>
                        <option value="">Seleccione un servicio...</option>
                        {servicios.map((sv) => <option key={sv.id} value={sv.id}>{sv.nombre}</option>)}
                    </select>
                    {errors.servicio_id && <p className="mt-1 text-xs text-red-500">{errors.servicio_id.message}</p>}
                </div>
                )}

                {tipo === 'INCIDENTE' && (
                    <>
                <div>
                    <LabelConTooltip htmlFor="impacto" requerido tooltip="Ayuda a calcular la prioridad.">
                        ¿A quién afecta?
                    </LabelConTooltip>
                    <select id="impacto" {...register('impacto')} className={inputClass(!!errors.impacto)}>
                        <option value="">Seleccione...</option>
                        {OPCIONES_IMPACTO.map((o) => <option key={o.valor} value={o.valor}>{o.texto}</option>)}
                    </select>
                    {errors.impacto && <p className="mt-1 text-xs text-red-500">{errors.impacto.message}</p>}
                </div>
                <div>
                    <LabelConTooltip htmlFor="urgencia" requerido tooltip="Ayuda a calcular la prioridad.">
                        ¿Cuánto afecta al trabajo?
                    </LabelConTooltip>
                    <select id="urgencia" {...register('urgencia')} className={inputClass(!!errors.urgencia)}>
                        <option value="">Seleccione...</option>
                        {OPCIONES_URGENCIA.map((o) => <option key={o.valor} value={o.valor}>{o.texto}</option>)}
                    </select>
                    {errors.urgencia && <p className="mt-1 text-xs text-red-500">{errors.urgencia.message}</p>}
                </div>
                    </>
                )}

                <div className="col-span-1 md:col-span-2">
                    <LabelConTooltip
                        htmlFor="activo_id"
                        tooltip={defaultActivoId
                            ? 'Se pre-seleccionó el equipo asignado a ti. Cámbialo si el problema es con otro equipo.'
                            : 'Solo se muestran equipos operativos de tu área. Si no aparece el tuyo, el técnico lo identificará.'}
                    >
                        <MonitorSmartphone className="h-4 w-4 text-text-muted" />
                        Equipo involucrado
                        <span className="ml-1 text-xs font-normal text-text-placeholder">(Opcional)</span>
                    </LabelConTooltip>
                    <select id="activo_id" {...register('activo_id')} className={inputClass(false)}>
                        <option value="">Ninguno — el técnico lo identificará</option>
                        {activos?.map((activo) => (
                            <option key={activo.id} value={activo.id}>[{activo.codigo_patrimonial}] {activo.marca} {activo.modelo}</option>
                        ))}
                    </select>
                    {activos?.length === 0 && (
                        <p className="mt-1.5 text-xs text-amber-600 dark:text-amber-400 flex items-center gap-1">
                            <Info className="h-3 w-3 flex-shrink-0" />
                            No hay equipos operativos registrados en tu área.
                        </p>
                    )}
                </div>

                <div className="col-span-1 md:col-span-2">
                    <LabelConTooltip htmlFor="descripcion" requerido tooltip="Cuanto más detalle des, más rápido podrá resolverlo el técnico. Incluye qué estabas haciendo y desde cuándo ocurre.">
                        Descripción detallada
                    </LabelConTooltip>
                    <CampoTextoConContador
                        id="descripcion"
                        label=""
                        maxLength={MAX_DESCRIPCION}
                        valorActual={descripcionActual}
                        error={errors.descripcion?.message}
                        rows={4}
                        placeholder="Detalla qué estabas haciendo, qué falló y desde cuándo ocurre..."
                        registration={register('descripcion')}
                    />
                </div>
            </div>

            {/* <div className="flex justify-end">
                <button
                    type="submit"
                    disabled={createTicket.isPending}
                    className="flex items-center gap-2 rounded-md bg-brand-primary px-6 py-2 text-sm font-medium text-white shadow-sm hover:shadow-glow hover:brightness-105 focus:outline-none focus:ring-2 focus:ring-brand-primary focus:ring-offset-2 focus:ring-offset-surface-main disabled:opacity-70 disabled:cursor-not-allowed transition-all duration-300"
                >
                    {createTicket.isPending ? (
                        <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Guardando...
                        </>
                    ) : 'Crear Ticket'}
                </button>
            </div> */}
            <FormActions
                submitLabel="Crear Ticket"
                pendingLabel="Guardando..."
                isPending={createTicket.isPending}
                onCancel={onCancel ? handleCancel : undefined}
            />
        </form>
    );
};