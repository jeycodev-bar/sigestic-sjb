// api/src/services/configuracion.service.ts
import prisma from '../config/prisma.js';
// import type { Prisma } from '../generated/prisma/index.js';
import { AppError } from '../errors/AppError.js';
import type {
    CrearAreaDTO,
    ActualizarAreaDTO,
    CrearCategoriaActivoDTO,
    ActualizarCategoriaActivoDTO,
    CrearCategoriaProblemaDTO,
    ActualizarCategoriaProblemaDTO,
} from '../schemas/configuracion.schema.js';

// ── ÁREAS ─────────────────────────────────────────────────────────────────────
export class ConfiguracionService {

    // ── Áreas ─────────────────────────────────────────────────────────────────

    static async obtenerAreas() {
        return await prisma.area.findMany({
            include: {
                area_padre: { select: { id: true, nombre: true } },
                sub_areas: { select: { id: true, nombre: true, activo: true } },
                responsable: { select: { id: true, nombre: true } },
                _count: {
                    select: { usuarios: true, activos: true, tickets: true },
                },
            },
            orderBy: [
                { area_padre_id: 'asc' },
                { nombre: 'asc' },
            ],
        });
    }

    static async obtenerAreaPorId(id: string) {
        const area = await prisma.area.findUnique({
            where: { id },
            include: {
                area_padre: { select: { id: true, nombre: true } },
                sub_areas: { select: { id: true, nombre: true, activo: true } },
                responsable: { select: { id: true, nombre: true } },
                _count: {
                    select: { usuarios: true, activos: true, tickets: true },
                },
            },
        });
        if (!area) throw new AppError('Área no encontrada', 404);
        return area;
    }

    static async crearArea(data: CrearAreaDTO) {
        const existente = await prisma.area.findUnique({
            where: { nombre: data.nombre },
        });
        if (existente) {
            throw new AppError(`Ya existe un área con el nombre "${data.nombre}"`, 409);
        }

        if (data.codigo) {
            const codigoExistente = await prisma.area.findUnique({
                where: { codigo: data.codigo },
            });
            if (codigoExistente) {
                throw new AppError(`El código "${data.codigo}" ya está en uso`, 409);
            }
        }

        if (data.area_padre_id) {
            const padre = await prisma.area.findUnique({
                where: { id: data.area_padre_id },
            });
            if (!padre) throw new AppError('El área padre indicada no existe', 404);
            if (!padre.activo) {
                throw new AppError('No se puede crear un sub-área de un área inactiva', 422);
            }
        }

        return await prisma.area.create({
            data: {
                nombre: data.nombre,
                codigo: data.codigo ?? null,
                descripcion: data.descripcion ?? null,
                ubicacion: data.ubicacion ?? null,
                area_padre_id: data.area_padre_id ?? null,
            },
            include: {
                area_padre: { select: { id: true, nombre: true } },
                _count: {
                    select: { usuarios: true, activos: true, tickets: true },
                },
            },
        });
    }

    static async actualizarArea(id: string, data: ActualizarAreaDTO) {
        const area = await prisma.area.findUnique({ where: { id } });
        if (!area) throw new AppError('Área no encontrada', 404);

        if (data.nombre && data.nombre !== area.nombre) {
            const existente = await prisma.area.findUnique({
                where: { nombre: data.nombre },
            });
            if (existente) {
                throw new AppError(
                    `Ya existe un área con el nombre "${data.nombre}"`,
                    409
                );
            }
        }

        // Prevenir que un área sea su propio padre
        if (data.area_padre_id && data.area_padre_id === id) {
            throw new AppError('Un área no puede ser su propio padre', 422);
        }

        return await prisma.area.update({
            where: { id },
            data: {
                ...(data.nombre !== undefined && { nombre: data.nombre }),
                ...(data.codigo !== undefined && { codigo: data.codigo ?? null }),
                ...(data.descripcion !== undefined && { descripcion: data.descripcion ?? null }),
                ...(data.ubicacion !== undefined && { ubicacion: data.ubicacion ?? null }),
                ...(data.area_padre_id !== undefined && { area_padre_id: data.area_padre_id ?? null }),
            },
            include: {
                area_padre: { select: { id: true, nombre: true } },
                _count: {
                    select: { usuarios: true, activos: true, tickets: true },
                },
            },
        });
    }

    static async cambiarEstadoArea(id: string, activo: boolean) {
        const area = await prisma.area.findUnique({
            where: { id },
            include: { _count: { select: { usuarios: true, activos: true } } },
        });
        if (!area) throw new AppError('Área no encontrada', 404);

        // No desactivar si tiene usuarios o activos vinculados
        if (!activo) {
            if (area._count.usuarios > 0) {
                throw new AppError(
                    `No se puede desactivar un área con ${area._count.usuarios} usuario(s) activo(s)`,
                    422
                );
            }
            if (area._count.activos > 0) {
                throw new AppError(
                    `No se puede desactivar un área con ${area._count.activos} activo(s) asignado(s)`,
                    422
                );
            }
        }

        return await prisma.area.update({
            where: { id },
            data: { activo },
        });
    }

    // ── Categorías de activos ─────────────────────────────────────────────────

    static async obtenerCategoriasActivo() {
        return await prisma.categoriaActivo.findMany({
            include: {
                _count: { select: { activos: true } },
            },
            orderBy: { nombre: 'asc' },
        });
    }

    static async crearCategoriaActivo(data: CrearCategoriaActivoDTO) {
        const existente = await prisma.categoriaActivo.findUnique({
            where: { nombre: data.nombre },
        });
        if (existente) {
            throw new AppError(
                `Ya existe una categoría de activo con el nombre "${data.nombre}"`,
                409
            );
        }

        return await prisma.categoriaActivo.create({
            data: {
                nombre: data.nombre,
                descripcion: data.descripcion ?? null,
            },
            include: { _count: { select: { activos: true } } },
        });
    }

    static async actualizarCategoriaActivo(
        id: string,
        data: ActualizarCategoriaActivoDTO
    ) {
        const cat = await prisma.categoriaActivo.findUnique({ where: { id } });
        if (!cat) throw new AppError('Categoría no encontrada', 404);

        if (data.nombre && data.nombre !== cat.nombre) {
            const existente = await prisma.categoriaActivo.findUnique({
                where: { nombre: data.nombre },
            });
            if (existente) {
                throw new AppError(
                    `Ya existe una categoría con el nombre "${data.nombre}"`,
                    409
                );
            }
        }

        return await prisma.categoriaActivo.update({
            where: { id },
            data: {
                ...(data.nombre !== undefined && { nombre: data.nombre }),
                ...(data.descripcion !== undefined && { descripcion: data.descripcion ?? null }),
            },
            include: { _count: { select: { activos: true } } },
        });
    }

    static async cambiarEstadoCategoriaActivo(id: string, activo: boolean) {
        const cat = await prisma.categoriaActivo.findUnique({
            where: { id },
            include: { _count: { select: { activos: true } } },
        });
        if (!cat) throw new AppError('Categoría no encontrada', 404);

        if (!activo && cat._count.activos > 0) {
            throw new AppError(
                `No se puede desactivar una categoría con ${cat._count.activos} activo(s) asignado(s)`,
                422
            );
        }

        return await prisma.categoriaActivo.update({
            where: { id },
            data: { activo },
        });
    }

    // ── Categorías de problemas ───────────────────────────────────────────────

    static async obtenerCategoriasProblema() {
        return await prisma.categoriaProblema.findMany({
            include: {
                _count: { select: { tickets: true } },
            },
            orderBy: { nombre: 'asc' },
        });
    }

    static async crearCategoriaProblema(data: CrearCategoriaProblemaDTO) {
        const existente = await prisma.categoriaProblema.findUnique({
            where: { nombre: data.nombre },
        });
        if (existente) {
            throw new AppError(
                `Ya existe una categoría de problema con el nombre "${data.nombre}"`,
                409
            );
        }

        return await prisma.categoriaProblema.create({
            data: {
                nombre: data.nombre,
                descripcion: data.descripcion ?? null,
                prioridad_sugerida: data.prioridad_sugerida ?? null,
            },
            include: { _count: { select: { tickets: true } } },
        });
    }

    static async actualizarCategoriaProblema(
        id: string,
        data: ActualizarCategoriaProblemaDTO
    ) {
        const cat = await prisma.categoriaProblema.findUnique({ where: { id } });
        if (!cat) throw new AppError('Categoría no encontrada', 404);

        if (data.nombre && data.nombre !== cat.nombre) {
            const existente = await prisma.categoriaProblema.findUnique({
                where: { nombre: data.nombre },
            });
            if (existente) {
                throw new AppError(
                    `Ya existe una categoría con el nombre "${data.nombre}"`,
                    409
                );
            }
        }

        return await prisma.categoriaProblema.update({
            where: { id },
            data: {
                ...(data.nombre !== undefined && { nombre: data.nombre }),
                ...(data.descripcion !== undefined && { descripcion: data.descripcion ?? null }),
                ...(data.prioridad_sugerida !== undefined && { prioridad_sugerida: data.prioridad_sugerida ?? null }),
            },
            include: { _count: { select: { tickets: true } } },
        });
    }

    static async cambiarEstadoCategoriaProblema(id: string, activo: boolean) {
        const cat = await prisma.categoriaProblema.findUnique({
            where: { id },
            include: { _count: { select: { tickets: true } } },
        });
        if (!cat) throw new AppError('Categoría no encontrada', 404);

        if (!activo && cat._count.tickets > 0) {
            throw new AppError(
                `No se puede desactivar una categoría con ${cat._count.tickets} ticket(s) registrado(s)`,
                422
            );
        }

        return await prisma.categoriaProblema.update({
            where: { id },
            data: { activo },
        });
    }
}