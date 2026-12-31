// api/src/modules/catalogo/catalogo.service.ts
import prisma from '#shared/config/prisma.js';
import { EstadoActivo } from '#generated/prisma/index.js';

export class CatalogoService {
    static async obtenerAreas() {
        return await prisma.area.findMany({
            where: { activo: true },
            select: { id: true, nombre: true, codigo: true },
            orderBy: { nombre: 'asc' }
        });
    }

    static async obtenerCategoriasProblema() {
        return await prisma.categoriaProblema.findMany({
            where: { activo: true },
            select: {
                id: true,
                nombre: true,
                prioridad_sugerida: true, // ← agregar este campo
            },
            orderBy: { nombre: 'asc' },
        });
    }

    // Ahora incluye usuario_asignado_id para que el frontend pueda
    // pre-seleccionar el activo asignado al usuario autenticado.
    static async obtenerServicios() {
        return await prisma.servicio.findMany({
            where: { activo: true, categoria: { activo: true } },
            select: {
                id: true,
                nombre: true,
                descripcion: true,
                prioridad: true,
                categoria: { select: { id: true, nombre: true } },
            },
            orderBy: { nombre: 'asc' },
        });
    }

    static async obtenerActivosPorArea(area_id: string) {
        return await prisma.activo.findMany({
            where: {
                area_id,
                estado: EstadoActivo.OPERATIVO,
            },
            select: {
                id: true,
                codigo_patrimonial: true,
                marca: true,
                modelo: true,
                usuario_asignado_id: true, // ← necesario para smart default
            },
            orderBy: { codigo_patrimonial: 'asc' },
        });
    }



    // Devuelve TODOS los activos operativos con su area_id incluido.
    // Diseñado exclusivamente para selectores de formulario — payload mínimo.
    // El filtrado por área ocurre en el cliente, no en el servidor,
    // porque el volumen es pequeño y evita la latencia de carga en cascada.
    static async obtenerActivosOperativosParaSelector() {
        return await prisma.activo.findMany({
            where: {
                estado: EstadoActivo.OPERATIVO,
            },
            select: {
                id: true,
                codigo_patrimonial: true,
                marca: true,
                modelo: true,
                area_id: true,   // Necesario para el filtro en cliente
                area: {
                    select: { nombre: true },
                },
            },
            orderBy: [
                { area_id: 'asc' },
                { codigo_patrimonial: 'asc' },
            ],
        });
    }
}