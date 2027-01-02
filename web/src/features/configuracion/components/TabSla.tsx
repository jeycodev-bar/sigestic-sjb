import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { ConfiguracionSla, FranjaLaboral, ObjetivoSla } from '@sigetic/contratos';
import { Button, ErrorState, LoadingState } from '../../../components/ui';
import { api } from '../../../config/axios';
import type { ApiResponse } from '../../../types';

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const RUTA = '/configuracion/sla';
const campo = 'rounded-md border border-ui-border bg-surface-main text-text-main py-1 px-2 text-sm';
const caja = 'bg-surface-main rounded-xl border border-ui-border shadow-sm p-5 space-y-3';

const aHora = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;
const aMinutos = (hora: string) => Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3, 5));

function datos(r: ApiResponse<ConfiguracionSla>): ConfiguracionSla {
    if (!r.data) throw new Error(r.error ?? 'No se pudo completar la operación');
    return r.data;
}

function useGuardar<T>(peticion: (entrada: T) => Promise<ConfiguracionSla>) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: peticion,
        onSuccess: (config) => { qc.setQueryData(['config-sla'], config); toast.success('Configuración guardada'); },
    });
}

const Horario = ({ inicial }: { inicial: FranjaLaboral[] }) => {
    const [franjas, setFranjas] = useState(inicial);
    const guardar = useGuardar(async (f: FranjaLaboral[]) =>
        datos((await api.put<ApiResponse<ConfiguracionSla>>(`${RUTA}/horario`, { franjas: f })).data));
    const editar = (i: number, cambio: Partial<FranjaLaboral>) => {
        setFranjas((actual) => actual.map((f, j) => (j === i ? { ...f, ...cambio } : f)));
    };

    return (
        <section className={caja}>
            <h2 className="text-base font-semibold text-text-main">Horario laboral</h2>
            {franjas.map((f, i) => (
                <div key={i} className="flex flex-wrap items-center gap-2">
                    <select aria-label="Día" value={f.dia_semana} onChange={(e) => { editar(i, { dia_semana: Number(e.target.value) }); }} className={campo}>
                        {DIAS.map((d, n) => <option key={d} value={n + 1}>{d}</option>)}
                    </select>
                    <input type="time" aria-label="Desde" value={aHora(f.inicio_min)} onChange={(e) => { editar(i, { inicio_min: aMinutos(e.target.value) }); }} className={campo} />
                    <input type="time" aria-label="Hasta" value={aHora(f.fin_min)} onChange={(e) => { editar(i, { fin_min: aMinutos(e.target.value) }); }} className={campo} />
                    <button type="button" aria-label="Quitar tramo" onClick={() => { setFranjas((a) => a.filter((_, j) => j !== i)); }}>
                        <Trash2 className="h-4 w-4 text-text-muted" />
                    </button>
                </div>
            ))}
            <div className="flex gap-2">
                <button type="button" className={campo} onClick={() => { setFranjas((a) => [...a, { dia_semana: 1, inicio_min: 465, fin_min: 780 }]); }}>
                    Agregar tramo
                </button>
                <Button size="md" disabled={guardar.isPending} onClick={() => {
                    guardar.mutate(franjas.map(({ dia_semana, inicio_min, fin_min }) => ({ dia_semana, inicio_min, fin_min })));
                }}>
                    Guardar horario
                </Button>
            </div>
        </section>
    );
};

const Feriados = ({ lista }: { lista: ConfiguracionSla['feriados'] }) => {
    const [fecha, setFecha] = useState('');
    const [nombre, setNombre] = useState('');
    const crear = useGuardar(async (f: { fecha: string; nombre: string }) =>
        datos((await api.post<ApiResponse<ConfiguracionSla>>(`${RUTA}/feriados`, f)).data));
    const eliminar = useGuardar(async (id: string) =>
        datos((await api.delete<ApiResponse<ConfiguracionSla>>(`${RUTA}/feriados/${id}`)).data));

    return (
        <section className={caja}>
            <h2 className="text-base font-semibold text-text-main">Feriados y días no laborables</h2>
            <ul className="max-h-64 overflow-y-auto divide-y divide-ui-divider text-sm text-text-main">
                {lista.map((f) => (
                    <li key={f.id} className="flex items-center justify-between gap-2 py-1">
                        <span>{f.fecha.split('-').reverse().join('/')} · {f.nombre}</span>
                        <button type="button" aria-label={`Quitar ${f.nombre}`} disabled={eliminar.isPending} onClick={() => { eliminar.mutate(f.id); }}>
                            <Trash2 className="h-4 w-4 text-text-muted" />
                        </button>
                    </li>
                ))}
            </ul>
            <div className="flex flex-wrap gap-2">
                <input type="date" aria-label="Fecha" value={fecha} onChange={(e) => { setFecha(e.target.value); }} className={campo} />
                <input aria-label="Motivo" placeholder="Motivo" value={nombre} maxLength={100} onChange={(e) => { setNombre(e.target.value); }} className={campo} />
                <Button size="md" disabled={!fecha || nombre.trim().length < 3 || crear.isPending} onClick={() => {
                    crear.mutate({ fecha, nombre: nombre.trim() }, { onSuccess: () => { setFecha(''); setNombre(''); } });
                }}>
                    Agregar
                </Button>
            </div>
        </section>
    );
};

const Objetivos = ({ inicial }: { inicial: ObjetivoSla[] }) => {
    const [filas, setFilas] = useState(inicial);
    const guardar = useGuardar(async (objetivos: ObjetivoSla[]) =>
        datos((await api.put<ApiResponse<ConfiguracionSla>>(`${RUTA}/objetivos`, { objetivos })).data));

    return (
        <section className={caja}>
            <h2 className="text-base font-semibold text-text-main">Objetivos (minutos hábiles)</h2>
            <p className="text-xs text-text-muted">Un día hábil del horario oficial son 480 minutos. Los cambios valen para tickets nuevos.</p>
            {filas.map((o, i) => (
                <div key={`${o.tipo}-${o.prioridad}`} className="flex flex-wrap items-center gap-2 text-sm text-text-main">
                    <span className="w-44">{o.tipo === 'INCIDENTE' ? 'Incidente' : 'Solicitud'} · {o.prioridad}</span>
                    {(['min_respuesta', 'min_resolucion'] as const).map((clave) => (
                        <input
                            key={clave}
                            type="number"
                            min={1}
                            aria-label={clave === 'min_respuesta' ? 'Respuesta' : 'Resolución'}
                            value={o[clave]}
                            onChange={(e) => { setFilas((a) => a.map((x, j) => (j === i ? { ...x, [clave]: Number(e.target.value) } : x))); }}
                            className={`${campo} w-24`}
                        />
                    ))}
                </div>
            ))}
            <Button size="md" disabled={guardar.isPending} onClick={() => {
                guardar.mutate(filas.map(({ tipo, prioridad, min_respuesta, min_resolucion }) => ({ tipo, prioridad, min_respuesta, min_resolucion })));
            }}>
                Guardar objetivos
            </Button>
        </section>
    );
};

export const TabSla = () => {
    const { data, isError } = useQuery({
        queryKey: ['config-sla'],
        queryFn: async () => datos((await api.get<ApiResponse<ConfiguracionSla>>(RUTA)).data),
    });
    if (isError) return <ErrorState heightClassName="h-32" title="Error al cargar los datos" message="Intenta nuevamente." />;
    if (!data) return <LoadingState heightClassName="h-32" />;

    return (
        <div className="space-y-4">
            <Horario inicial={data.franjas} />
            <Feriados lista={data.feriados} />
            <Objetivos inicial={data.objetivos} />
        </div>
    );
};
