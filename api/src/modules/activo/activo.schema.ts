// api/src/modules/activo/activo.schema.ts
import { z } from 'zod';
import { EstadoActivo } from '#generated/prisma/index.js';

const direccionIpSchema = z.preprocess(
    (valor) => (typeof valor === 'string' ? valor.trim() || null : valor),
    z.ipv4('Dirección IPv4 inválida').nullable(),
);

export const crearActivoSchema = z.object({
    codigo_patrimonial: z.string().min(1, 'El código patrimonial es obligatorio').max(50),
    nombre: z.string().max(100).optional(),
    marca: z.string().min(1, 'La marca es obligatoria').max(80),
    modelo: z.string().min(1, 'El modelo es obligatorio').max(80),
    numero_serie: z.string().max(100).optional(),
    direccion_ip: direccionIpSchema.optional(),
    estado: z.enum(['OPERATIVO', 'EN_MANTENIMIENTO', 'DE_BAJA', 'EN_ALMACEN']).default('OPERATIVO'),
    fecha_adquisicion: z.string().optional(),
    valor_compra: z.coerce.number().positive('El valor debe ser positivo').optional(),
    observaciones: z.string().max(1000).optional(),
    categoria_id: z.uuid('ID de categoría inválido'),
    area_id: z.uuid('ID de área inválido'),
    usuario_asignado_id: z.uuid('ID de usuario inválido').optional(),
});

export const actualizarActivoSchema = z.object({
    // Campos requeridos en creación — en actualización son opcionales
    marca: z.string().min(1).max(80).optional(),
    modelo: z.string().min(1).max(80).optional(),
    estado: z.enum(['OPERATIVO', 'EN_MANTENIMIENTO', 'DE_BAJA', 'EN_ALMACEN']).optional(),
    categoria_id: z.uuid().optional(),
    area_id: z.uuid().optional(),
    // Campos nullable: pueden venir como string para setear o null para borrar
    nombre: z.string().max(100).nullable().optional(),
    numero_serie: z.string().max(100).nullable().optional(),
    direccion_ip: direccionIpSchema.optional(), // string = setear, null = liberar, undefined = no tocar
    observaciones: z.string().max(1000).nullable().optional(),
    usuario_asignado_id: z.uuid().nullable().optional(),
    fecha_adquisicion: z.string().nullable().optional(),
    valor_compra: z.number().positive().nullable().optional(),
});

export const registrarTrasladoSchema = z.object({
    destino_area_id: z.uuid('ID de área destino inválido'),
    motivo: z.string().min(10, 'El motivo debe tener al menos 10 caracteres').max(500),
});

export const filtrosActivoSchema = z.object({
    categoria_id: z.uuid().optional(),
    area_id: z.uuid().optional(),
    estado: z.enum(['OPERATIVO', 'EN_MANTENIMIENTO', 'DE_BAJA', 'EN_ALMACEN']).optional(),
    busqueda: z.string().max(100).optional(),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
});

export const asignarUsuarioSchema = z.object({
    usuario_id: z.uuid('ID de usuario inválido').nullable(),
    // null = desasignar el equipo
});

export const cambiarEstadoActivoSchema = z.object({
    estado: z.enum(EstadoActivo),
    observaciones: z.string().max(500).optional(),
});

export type CambiarEstadoActivoDTO = z.infer<typeof cambiarEstadoActivoSchema>;

export type CrearActivoDTO = z.infer<typeof crearActivoSchema>;
export type ActualizarActivoDTO = z.infer<typeof actualizarActivoSchema>;
export type RegistrarTrasladoDTO = z.infer<typeof registrarTrasladoSchema>;
export type FiltrosActivoDTO = z.infer<typeof filtrosActivoSchema>;

export type AsignarUsuarioDTO = z.infer<typeof asignarUsuarioSchema>;