// api/src/modules/ticket/ticket.schema.test.ts
import { describe, it, expect } from 'vitest';
import {
    cerrarTicketSchema,
    asignarTecnicoSchema,
    vincularActivoSchema,
    motivoTicketSchema,
    crearTicketSchema,
    filtrosTicketSchema,
} from './ticket.schema.js';

const UUID = '3f1c2b7a-9d4e-4c1a-8b6f-2a5d7e9c0b13';

describe('cerrarTicketSchema', () => {
    it.each([1, 3, 5])('acepta una calificación entera válida (%i)', (calificacion) => {
        expect(cerrarTicketSchema.safeParse({ calificacion }).success).toBe(true);
    });

    it.each([0, 6, 4.5, -1, '5', null, undefined, NaN])('rechaza la calificación %j', (calificacion) => {
        expect(cerrarTicketSchema.safeParse({ calificacion }).success).toBe(false);
    });

    it('el comentario es opcional y se limita a 1000 caracteres', () => {
        expect(cerrarTicketSchema.safeParse({ calificacion: 5, comentario: 'Muy bien' }).success).toBe(true);
        expect(cerrarTicketSchema.safeParse({ calificacion: 5, comentario: 'x'.repeat(1001) }).success).toBe(false);
    });
});

describe('asignarTecnicoSchema', () => {
    it('exige un UUID', () => {
        expect(asignarTecnicoSchema.safeParse({ tecnico_id: UUID }).success).toBe(true);
        expect(asignarTecnicoSchema.safeParse({ tecnico_id: 'abc' }).success).toBe(false);
        expect(asignarTecnicoSchema.safeParse({}).success).toBe(false);
    });
});

describe('vincularActivoSchema', () => {
    it('acepta un UUID o null (desvincular) y rechaza un cuerpo vacío', () => {
        expect(vincularActivoSchema.safeParse({ activo_id: UUID }).success).toBe(true);
        expect(vincularActivoSchema.safeParse({ activo_id: null }).success).toBe(true);
        expect(vincularActivoSchema.safeParse({}).success).toBe(false);
        expect(vincularActivoSchema.safeParse({ activo_id: 'no-es-uuid' }).success).toBe(false);
    });
});

describe('motivoTicketSchema', () => {
    it('exige entre 10 y 500 caracteres', () => {
        expect(motivoTicketSchema.safeParse({ motivo: 'corto' }).success).toBe(false);
        expect(motivoTicketSchema.safeParse({ motivo: 'Esperando el repuesto' }).success).toBe(true);
        expect(motivoTicketSchema.safeParse({ motivo: 'x'.repeat(501) }).success).toBe(false);
    });
});

describe('crearTicketSchema', () => {
    const valido = {
        titulo: 'Impresora sin red',
        descripcion: 'La impresora dejó de responder',
        impacto: 'MEDIO',
        urgencia: 'MEDIA',
        categoria_id: UUID,
        area_id: UUID,
    };

    it('exige impacto y urgencia solo en incidentes', () => {
        const sinClasificar = { ...valido, impacto: undefined, urgencia: undefined };
        expect(crearTicketSchema.safeParse(sinClasificar).success).toBe(false);
        expect(crearTicketSchema.safeParse({ ...sinClasificar, tipo: 'SOLICITUD' }).success).toBe(false);
        const solicitud = { ...sinClasificar, tipo: 'SOLICITUD', categoria_id: undefined, servicio_id: valido.categoria_id };
        expect(crearTicketSchema.safeParse(solicitud).success).toBe(true);
    });

    it('acepta un ticket válido con o sin equipo', () => {
        expect(crearTicketSchema.safeParse(valido).success).toBe(true);
        expect(crearTicketSchema.safeParse({ ...valido, activo_id: UUID }).success).toBe(true);
    });

    it('rechaza impactos inventados y títulos demasiado cortos', () => {
        expect(crearTicketSchema.safeParse({ ...valido, impacto: 'ENORME' }).success).toBe(false);
        expect(crearTicketSchema.safeParse({ ...valido, titulo: 'abc' }).success).toBe(false);
    });
});

describe('filtrosTicketSchema', () => {
    it('aplica valores por defecto y convierte page/limit desde texto', () => {
        const r = filtrosTicketSchema.parse({});
        expect(r).toMatchObject({ page: 1, limit: 20 });
        expect(filtrosTicketSchema.parse({ page: '3', limit: '50' })).toMatchObject({ page: 3, limit: 50 });
    });

    it('limita limit a 100 y rechaza estados inexistentes', () => {
        expect(filtrosTicketSchema.safeParse({ limit: '500' }).success).toBe(false);
        expect(filtrosTicketSchema.safeParse({ estado: 'COMPLETADO' }).success).toBe(false);
    });
});
