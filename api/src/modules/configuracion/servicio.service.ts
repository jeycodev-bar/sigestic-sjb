// api/src/modules/configuracion/servicio.service.ts
// Administración del catálogo. No se eliminan servicios: se desactivan, para
// conservar la historia de los tickets.
import prisma from '#shared/config/prisma.js';
import { ConflictError, InvalidStateError, NotFoundError } from '#shared/errors/index.js';
import type { ActualizarServicioDTO, CrearServicioDTO } from './configuracion.schema.js';

const INCLUDE = {
    categoria: { select: { id: true, nombre: true, activo: true } },
    _count: { select: { tickets: true } },
} as const;

async function exigirNombreLibre(nombre: string, idActual?: string): Promise<void> {
    const otro = await prisma.servicio.findFirst({
        where: { nombre: { equals: nombre, mode: 'insensitive' } },
        select: { id: true },
    });
    if (otro && otro.id !== idActual) {
        throw new ConflictError(`Ya existe un servicio con el nombre "${nombre}"`);
    }
}

async function exigirCategoriaActiva(id: string): Promise<void> {
    const categoria = await prisma.categoriaProblema.findUnique({ where: { id }, select: { activo: true } });
    if (!categoria) throw new NotFoundError('Categoría');
    if (!categoria.activo) throw new InvalidStateError('La categoría está inactiva');
}

export class ServicioService {
    static obtenerTodos() {
        return prisma.servicio.findMany({ include: INCLUDE, orderBy: { nombre: 'asc' } });
    }

    static async crear(data: CrearServicioDTO) {
        await exigirNombreLibre(data.nombre);
        await exigirCategoriaActiva(data.categoria_id);
        return prisma.servicio.create({
            data: { ...data, descripcion: data.descripcion ?? null },
            include: INCLUDE,
        });
    }

    static async actualizar(id: string, data: ActualizarServicioDTO) {
        const actual = await prisma.servicio.findUnique({ where: { id } });
        if (!actual) throw new NotFoundError('Servicio');
        if (data.nombre !== undefined) await exigirNombreLibre(data.nombre, id);
        if (data.categoria_id !== undefined && data.categoria_id !== actual.categoria_id) {
            await exigirCategoriaActiva(data.categoria_id);
        }
        return prisma.servicio.update({
            where: { id },
            data: {
                ...(data.nombre !== undefined && { nombre: data.nombre }),
                ...(data.descripcion !== undefined && { descripcion: data.descripcion || null }),
                ...(data.categoria_id !== undefined && { categoria_id: data.categoria_id }),
                ...(data.prioridad !== undefined && { prioridad: data.prioridad }),
            },
            include: INCLUDE,
        });
    }

    static async cambiarEstado(id: string, activo: boolean) {
        const actual = await prisma.servicio.findUnique({ where: { id }, select: { categoria_id: true } });
        if (!actual) throw new NotFoundError('Servicio');
        if (activo) await exigirCategoriaActiva(actual.categoria_id);
        return prisma.servicio.update({ where: { id }, data: { activo }, include: INCLUDE });
    }
}
