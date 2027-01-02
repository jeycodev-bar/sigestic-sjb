// api/src/modules/sla/sla.admin.ts — calendario y objetivos (solo administrador)
import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import prisma from '#shared/config/prisma.js';
import { ConflictError } from '#shared/errors/index.js';
import { extraerParamId } from '#shared/utils/request.utils.js';
import type { Prisma } from '#generated/prisma/index.js';
import { recalcularVencimientos } from './sla.relojes.js';

const franja = z
    .object({
        dia_semana: z.number().int().min(1).max(7),
        inicio_min: z.number().int().min(0).max(1439),
        fin_min: z.number().int().min(1).max(1440),
    })
    .refine((f) => f.fin_min > f.inicio_min, 'Cada tramo debe terminar después de empezar');

const solapadas = (franjas: z.infer<typeof franja>[]) =>
    franjas.some((a, i) =>
        franjas.some((b, j) => i < j && a.dia_semana === b.dia_semana && a.inicio_min < b.fin_min && b.inicio_min < a.fin_min)
    );

export const horarioSchema = z.object({
    franjas: z
        .array(franja)
        .min(1, 'Define al menos un tramo laborable')
        .max(50)
        .refine((f) => !solapadas(f), 'Hay tramos que se superponen'),
});

export const feriadoSchema = z.object({
    fecha: z.iso.date('Fecha inválida'),
    nombre: z.string().trim().min(3).max(100),
});

export const objetivosSchema = z.object({
    objetivos: z
        .array(
            z.object({
                tipo: z.enum(['INCIDENTE', 'SOLICITUD']),
                prioridad: z.enum(['BAJA', 'MEDIA', 'ALTA', 'CRITICA']),
                min_respuesta: z.number().int().min(1).max(100_000),
                min_resolucion: z.number().int().min(1).max(100_000),
            })
        )
        .min(1)
        .max(8),
});

async function leerConfiguracion() {
    const [franjas, feriados, objetivos] = await Promise.all([
        prisma.franjaLaboral.findMany({ orderBy: [{ dia_semana: 'asc' }, { inicio_min: 'asc' }] }),
        prisma.feriado.findMany({ orderBy: { fecha: 'asc' } }),
        prisma.objetivoSla.findMany({ orderBy: [{ tipo: 'asc' }, { prioridad: 'desc' }] }),
    ]);
    return {
        franjas,
        feriados: feriados.map((f) => ({ ...f, fecha: f.fecha.toISOString().slice(0, 10) })),
        objetivos,
    };
}

/** Cambia el calendario y recalcula los plazos abiertos en la misma transacción. */
const cambiarCalendario = (cambio: (tx: Prisma.TransactionClient) => Promise<unknown>) =>
    prisma.$transaction(
        async (tx) => {
            await cambio(tx);
            await recalcularVencimientos(tx);
        },
        { timeout: 30_000 }
    );

type Manejador = (req: Request, res: Response, next: NextFunction) => Promise<void>;

const responder = (accion: (req: Request, next: NextFunction) => Promise<boolean | undefined>): Manejador =>
    async (req, res, next) => {
        try {
            if ((await accion(req, next)) === false) return;
            res.json({ success: true, data: await leerConfiguracion() });
        } catch (error) {
            next(error);
        }
    };

export const obtenerSla = responder(() => Promise.resolve(true));

export const guardarHorario = responder(async (req) => {
    const { franjas } = req.body as z.infer<typeof horarioSchema>;
    await cambiarCalendario(async (tx) => {
        await tx.franjaLaboral.deleteMany();
        await tx.franjaLaboral.createMany({ data: franjas });
    });
    return true;
});

export const crearFeriado = responder(async (req) => {
    const { fecha, nombre } = req.body as z.infer<typeof feriadoSchema>;
    const dia = new Date(`${fecha}T00:00:00Z`);
    if (await prisma.feriado.findUnique({ where: { fecha: dia } })) {
        throw new ConflictError('Esa fecha ya está registrada');
    }
    await cambiarCalendario((tx) => tx.feriado.create({ data: { fecha: dia, nombre } }));
    return true;
});

export const eliminarFeriado = responder(async (req, next) => {
    const id = extraerParamId(req.params, 'id', next);
    if (id === null) return false;
    await cambiarCalendario((tx) => tx.feriado.deleteMany({ where: { id } }));
    return true;
});

// Solo afecta a los tickets nuevos o reclasificados: cada ticket guarda su objetivo
export const guardarObjetivos = responder(async (req) => {
    const { objetivos } = req.body as z.infer<typeof objetivosSchema>;
    await prisma.$transaction(
        objetivos.map((o) =>
            prisma.objetivoSla.upsert({
                where: { tipo_prioridad: { tipo: o.tipo, prioridad: o.prioridad } },
                update: o,
                create: o,
            })
        )
    );
    return true;
});
