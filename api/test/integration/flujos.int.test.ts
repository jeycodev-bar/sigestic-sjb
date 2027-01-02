import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { rm } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import bcrypt from 'bcrypt';

// Protección: estas pruebas escriben datos
if (!/_test(\?|$)/.test(process.env.DATABASE_URL ?? '')) {
    throw new Error('DATABASE_URL debe apuntar a una base cuyo nombre termine en _test');
}

// Base lógica de Redis aparte: los correos de prueba no llegan al worker de desarrollo
const redis = new URL(process.env.REDIS_URL ?? 'redis://localhost:6379');
redis.pathname = '/15';
process.env.REDIS_URL = redis.toString();

const { default: app } = await import('../../src/app.js');
const { default: prisma } = await import('#shared/config/prisma.js');
const { transaccionConAvisos } = await import('#modules/notificacion/notificacion.transaccion.js');
const { crearPrimerAdministrador } = await import('#modules/usuario/primerAdministrador.js');
const { emailQueue } = await import('#shared/config/queue.config.js');
const { inicializarSocketServer } = await import('#shared/sockets/socketServer.js');

const sufijo = randomUUID().slice(0, 8);
const clave = 'Prueba-Integracion-1';
let server: Server;
let base: string;
let token: string;
let areaId: string;
let categoriaId: string;
let categoriaActivoId: string;
let tecnicoId: string;

interface Respuesta {
    success: boolean;
    data: { id: string; token: string; numero_ticket: string; estado: string };
}

async function llamar(metodo: string, ruta: string, cuerpo?: object) {
    const res = await fetch(`${base}/api/v1${ruta}`, {
        method: metodo,
        headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
        ...(cuerpo && { body: JSON.stringify(cuerpo) }),
    });
    return { status: res.status, cuerpo: (await res.json()) as Respuesta };
}

const nuevoTicket = () => ({
    titulo: 'Impresora sin conexión',
    descripcion: 'La impresora del área no responde desde la mañana',
    impacto: 'MEDIO',
    urgencia: 'ALTA',
    categoria_id: categoriaId,
});

beforeAll(async () => {
    areaId = (await prisma.area.create({ data: { nombre: `Área ${sufijo}` } })).id;
    categoriaId = (await prisma.categoriaProblema.create({ data: { nombre: `Problema ${sufijo}` } })).id;
    categoriaActivoId = (await prisma.categoriaActivo.create({ data: { nombre: `Equipo ${sufijo}` } })).id;
    const password = await bcrypt.hash(clave, 4);
    const crear = (rol: 'ADMINISTRADOR' | 'TECNICO') =>
        prisma.usuario.create({
            data: { nombre: rol, email: `${rol.toLowerCase()}-${sufijo}@prueba.pe`, password, rol, area_id: areaId },
        });
    await crear('ADMINISTRADOR');
    tecnicoId = (await crear('TECNICO')).id;

    server = app.listen(0);
    inicializarSocketServer(server);
    await new Promise((r) => server.once('listening', r));
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
    server.close();
    await emailQueue.obliterate({ force: true });
    await emailQueue.close();
    await prisma.$disconnect();
});

describe('flujos principales', () => {
    it('informa que las dependencias responden', async () => {
        const res = await fetch(`${base}/api/v1/health/ready`, { headers: { 'X-Request-Id': 'prueba-123456' } });
        expect(res.status).toBe(200);
        expect(res.headers.get('x-request-id')).toBe('prueba-123456');
    });

    it('inicia sesión', async () => {
        const res = await llamar('POST', '/auth/login', { email: `administrador-${sufijo}@prueba.pe`, password: clave });
        expect(res.status).toBe(200);
        token = res.cuerpo.data.token;
    });

    it('genera códigos únicos al registrar tickets en paralelo', async () => {
        const res = await Promise.all(Array.from({ length: 10 }, () => llamar('POST', '/tickets', nuevoTicket())));
        expect(res.map((r) => r.status)).toEqual(Array(10).fill(201));
        expect(new Set(res.map((r) => r.cuerpo.data.numero_ticket)).size).toBe(10);
    });

    it('revierte el cambio si no puede guardar su notificación', async () => {
        const nombre = `Revertida ${sufijo}`;
        await expect(
            transaccionConAvisos(async (tx, avisar) => {
                await tx.area.create({ data: { nombre } });
                await avisar({
                    ticket_id: randomUUID(), // no existe: viola la clave foránea
                    destinatario_id: tecnicoId,
                    tipo: 'CAMBIO_ESTADO',
                    titulo: 'x',
                    mensaje: 'x',
                });
            })
        ).rejects.toThrow();
        expect(await prisma.area.count({ where: { nombre } })).toBe(0);
    });

    it('calcula la prioridad, registra a nombre de otro y permite reclasificar', async () => {
        const solicitante = await prisma.usuario.create({
            data: { nombre: 'Vecina', email: `sol-${sufijo}@prueba.pe`, password: 'x', rol: 'SOLICITANTE', area_id: areaId },
        });
        const res = await llamar('POST', '/tickets', {
            ...nuevoTicket(), prioridad: 'BAJA', solicitante_id: solicitante.id, canal: 'TELEFONO',
        });
        expect(res.status).toBe(201);
        const guardado = await prisma.ticket.findUniqueOrThrow({ where: { id: res.cuerpo.data.id } });
        expect(guardado).toMatchObject({
            prioridad: 'ALTA', // la enviada por el cliente se ignora
            area_id: areaId, solicitante_id: solicitante.id, canal: 'TELEFONO', tipo: 'INCIDENTE',
        });
        expect(guardado.registrado_por_id).not.toBeNull();

        const cambio = await llamar('PATCH', `/tickets/${guardado.id}/clasificacion`, {
            tipo: 'INCIDENTE', impacto: 'ALTO', urgencia: 'ALTA', motivo: 'Afecta la atención al público',
        });
        expect(cambio.status).toBe(200);
        expect((await prisma.ticket.findUniqueOrThrow({ where: { id: guardado.id } })).prioridad).toBe('CRITICA');
    });

    it('solo permite reclasificar al técnico asignado', async () => {
        const admin = token;
        const iniciarSesion = async (email: string) =>
            (await llamar('POST', '/auth/login', { email, password: clave })).cuerpo.data.token;
        const ajeno = `no-asignado-${sufijo}@prueba.pe`;
        await prisma.usuario.create({
            data: { nombre: 'No asignado', email: ajeno, password: await bcrypt.hash(clave, 4), rol: 'TECNICO' },
        });

        const { cuerpo } = await llamar('POST', '/tickets', nuevoTicket());
        const id = cuerpo.data.id;
        expect((await llamar('PATCH', `/tickets/${id}/asignar`, { tecnico_id: tecnicoId })).status).toBe(200);
        const reclasificar = (impacto: string, urgencia: string) =>
            llamar('PATCH', `/tickets/${id}/clasificacion`, {
                tipo: 'INCIDENTE', impacto, urgencia, motivo: 'Comprobación de permisos',
            });
        const prioridad = async () => (await prisma.ticket.findUniqueOrThrow({ where: { id } })).prioridad;

        try {
            token = await iniciarSesion(ajeno);
            expect((await reclasificar('BAJO', 'BAJA')).status).toBe(403);
            expect(await prioridad()).toBe('ALTA'); // sin cambios

            token = await iniciarSesion(`tecnico-${sufijo}@prueba.pe`);
            expect((await reclasificar('ALTO', 'ALTA')).status).toBe(200);
            expect(await prioridad()).toBe('CRITICA');
        } finally {
            token = admin;
        }
    });

    it('carga el catálogo inicial y una solicitud toma prioridad y categoría del servicio', async () => {
        const catalogo = await prisma.servicio.findMany();
        expect(catalogo.length).toBeGreaterThanOrEqual(12);
        const servicio = await prisma.servicio.findFirstOrThrow({
            where: { nombre: 'Configuración y soporte de periféricos' },
        });
        const solicitud = {
            titulo: 'Configurar un teclado', descripcion: 'Se requiere configurar un teclado nuevo',
            tipo: 'SOLICITUD', servicio_id: servicio.id,
        };

        const res = await llamar('POST', '/tickets', solicitud);
        expect(res.status).toBe(201);
        expect(await prisma.ticket.findUniqueOrThrow({ where: { id: res.cuerpo.data.id } })).toMatchObject({
            prioridad: 'BAJA', categoria_id: servicio.categoria_id, servicio_id: servicio.id,
        });

        // Reclasificar en ambos sentidos mantiene coherentes servicio y categoría
        const ruta2 = `/tickets/${res.cuerpo.data.id}/clasificacion`;
        const leer = () => prisma.ticket.findUniqueOrThrow({ where: { id: res.cuerpo.data.id } });
        const motivo = 'Comprobación de reclasificación';
        expect((await llamar('PATCH', ruta2, { tipo: 'INCIDENTE', impacto: 'ALTO', urgencia: 'ALTA', motivo })).status).toBe(200);
        expect(await leer()).toMatchObject({ prioridad: 'CRITICA', servicio_id: null });
        expect((await llamar('PATCH', ruta2, { tipo: 'SOLICITUD', servicio_id: servicio.id, motivo })).status).toBe(200);
        expect(await leer()).toMatchObject({ prioridad: 'BAJA', servicio_id: servicio.id, impacto: null });

        // El administrador lo desactiva: deja de poder solicitarse
        const ruta = `/configuracion/servicios/${servicio.id}/estado`;
        try {
            expect((await llamar('PATCH', ruta, { activo: false })).status).toBe(200);
            expect((await llamar('POST', '/tickets', solicitud)).status).toBeGreaterThanOrEqual(400);
        } finally {
            await llamar('PATCH', ruta, { activo: true });
        }
        const repetido = await llamar('POST', '/configuracion/servicios', {
            nombre: servicio.nombre.toUpperCase(), categoria_id: servicio.categoria_id, prioridad: 'BAJA',
        });
        expect(repetido.status).toBe(409);
    });

    it('mantiene coherentes las categorías y sus servicios', async () => {
        const base = await prisma.categoriaProblema.findMany({ select: { nombre: true } });
        expect(base.map((c) => c.nombre)).toContain('Correo electrónico');

        const nombre = `Categoría ${sufijo}`;
        const categoria = await prisma.categoriaProblema.create({ data: { nombre } });
        const servicio = await prisma.servicio.create({
            data: { nombre: `Servicio ${sufijo}`, categoria_id: categoria.id, prioridad: 'BAJA' },
        });
        const estadoCategoria = `/configuracion/categorias-problema/${categoria.id}/estado`;
        const estadoServicio = `/configuracion/servicios/${servicio.id}/estado`;

        const repetida = await llamar('POST', '/configuracion/categorias-problema', { nombre: nombre.toUpperCase() });
        expect(repetida.status).toBe(409);
        // Con servicios activos no se desactiva la categoría
        expect((await llamar('PATCH', estadoCategoria, { activo: false })).status).toBeGreaterThanOrEqual(400);
        expect((await llamar('PATCH', estadoServicio, { activo: false })).status).toBe(200);
        expect((await llamar('PATCH', estadoCategoria, { activo: false })).status).toBe(200);
        // Ni se activa un servicio dentro de una categoría inactiva
        expect((await llamar('PATCH', estadoServicio, { activo: true })).status).toBeGreaterThanOrEqual(400);
    });

    it('permite retirar una categoría con historial sin alterar sus tickets', async () => {
        const categoria = await prisma.categoriaProblema.create({ data: { nombre: `Retirada ${sufijo}` } });
        const creado = await llamar('POST', '/tickets', { ...nuevoTicket(), categoria_id: categoria.id });
        const ruta = `/configuracion/categorias-problema/${categoria.id}/estado`;

        expect((await llamar('PATCH', ruta, { activo: false })).status).toBe(200);
        expect((await llamar('GET', `/tickets/${creado.cuerpo.data.id}`)).status).toBe(200);
        const nuevo = await llamar('POST', '/tickets', { ...nuevoTicket(), categoria_id: categoria.id });
        expect(nuevo.status).toBeGreaterThanOrEqual(400);
    });

    it('conversación: respuestas públicas, notas internas y avisos', async () => {
        const admin = token;
        const sesion = async (email: string) =>
            (await llamar('POST', '/auth/login', { email, password: clave })).cuerpo.data.token;
        const crearUsuario = async (nombre: string, rol: 'SOLICITANTE' | 'TECNICO') =>
            prisma.usuario.create({
                data: { nombre, rol, area_id: areaId, email: `${nombre}-${sufijo}@prueba.pe`, password: await bcrypt.hash(clave, 4) },
            });
        const [vecino, extrano] = [await crearUsuario('vecino', 'SOLICITANTE'), await crearUsuario('extrano', 'SOLICITANTE')];
        const propio = await crearUsuario('tecnico-cliente', 'TECNICO');

        try {
            const id = (await llamar('POST', '/tickets', { ...nuevoTicket(), solicitante_id: vecino.id })).cuerpo.data.id;
            await llamar('PATCH', `/tickets/${id}/asignar`, { tecnico_id: tecnicoId });
            const ruta = `/tickets/${id}/comentarios`;
            const avisos = (destinatario_id: string) =>
                prisma.notificacion.count({ where: { ticket_id: id, destinatario_id, tipo: 'COMENTARIO_PUBLICO' } });
            const visibles = async () => {
                const res = await llamar('GET', `/tickets/${id}`);
                return (res.cuerpo.data as unknown as { seguimientos: { comentario: string | null }[] }).seguimientos.map((x) => x.comentario);
            };

            expect((await llamar('POST', ruta, { comentario: 'Nota solo del equipo' })).status).toBe(201);
            expect(await avisos(vecino.id)).toBe(0);
            await llamar('POST', ruta, { comentario: 'Revisaremos hoy', es_publico: true });
            expect(await avisos(vecino.id)).toBe(1);

            // El motivo de una reclasificación es interno, también el de registros antiguos
            await llamar('PATCH', `/tickets/${id}/clasificacion`, {
                tipo: 'INCIDENTE', impacto: 'ALTO', urgencia: 'ALTA', motivo: 'Motivo reservado del equipo',
            });
            await prisma.seguimientoTicket.create({
                data: {
                    ticket_id: id, usuario_id: tecnicoId, tipo_accion: 'CAMBIO_PRIORIDAD',
                    comentario: 'Motivo antiguo reservado', es_publico: true,
                },
            });
            expect(await visibles()).toEqual(expect.arrayContaining(['Motivo antiguo reservado']));

            token = await sesion(vecino.email);
            // Aunque pida una nota interna, lo del solicitante es público
            expect((await llamar('POST', ruta, { comentario: 'Gracias, espero', es_publico: false })).status).toBe(201);
            expect(await avisos(tecnicoId)).toBe(1);
            const delVecino = await visibles();
            expect(delVecino).toEqual(expect.arrayContaining(['Revisaremos hoy', 'Gracias, espero']));
            expect(delVecino).not.toContain('Nota solo del equipo');
            expect(JSON.stringify(delVecino)).not.toContain('reservado');

            token = await sesion(extrano.email);
            expect((await llamar('POST', ruta, { comentario: 'No es mío' })).status).toBe(403);

            // Un técnico que pide soporte ve su ticket como solicitante
            token = admin;
            const suyo = (await llamar('POST', '/tickets', { ...nuevoTicket(), solicitante_id: propio.id })).cuerpo.data.id;
            await llamar('PATCH', `/tickets/${suyo}/asignar`, { tecnico_id: tecnicoId });
            await llamar('POST', `/tickets/${suyo}/comentarios`, { comentario: 'Interno sobre el pedido' });
            token = await sesion(propio.email);
            const detalle = await llamar('GET', `/tickets/${suyo}`);
            expect(detalle.status).toBe(200);
            expect(JSON.stringify(detalle.cuerpo.data)).not.toContain('Interno sobre el pedido');
        } finally {
            token = admin;
        }
    });

    it('adjuntos: permisos, contenido real, máximo, descarga y retirada', async () => {
        const admin = token;
        const vecino = await prisma.usuario.create({
            data: { nombre: 'Con archivos', email: `adj-${sufijo}@prueba.pe`, password: await bcrypt.hash(clave, 4), rol: 'SOLICITANTE', area_id: areaId },
        });
        const id = (await llamar('POST', '/tickets', { ...nuevoTicket(), solicitante_id: vecino.id })).cuerpo.data.id;
        const url = `${base}/api/v1/tickets/${id}/adjuntos`;
        const PDF = '%PDF-1.7 contenido';
        const subir = async (contenido = PDF, nombre = 'informe año.pdf', publico = false) => {
            const form = new FormData();
            form.append('es_publico', String(publico));
            form.append('archivo', new Blob([contenido], { type: 'application/pdf' }), nombre);
            const res = await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body: form });
            return { status: res.status, cuerpo: (await res.json()) as { data: { id: string; nombre_archivo: string; es_publico: boolean } } };
        };
        const pedir = (adjunto: string, method = 'GET') =>
            fetch(`${url}/${adjunto}`, { method, headers: { Authorization: `Bearer ${token}` } });

        try {
            const interno = await subir();
            expect(interno.status).toBe(201);
            expect(interno.cuerpo.data).toMatchObject({ nombre_archivo: 'informe año.pdf', es_publico: false });
            expect((await subir('<script>x</script>')).status).toBe(422);

            token = (await llamar('POST', '/auth/login', { email: vecino.email, password: clave })).cuerpo.data.token;
            expect((await pedir(interno.cuerpo.data.id)).status).toBe(404);
            const propio = await subir(PDF, 'captura.pdf', false);
            expect(propio.cuerpo.data.es_publico).toBe(true);
            const descarga = await pedir(propio.cuerpo.data.id);
            expect(descarga.headers.get('content-disposition')).toContain('attachment');
            expect(await descarga.text()).toBe(PDF);
            const detalle = JSON.stringify((await llamar('GET', `/tickets/${id}`)).cuerpo.data);
            expect(detalle).not.toContain('informe año');
            expect(detalle).not.toContain('uploads/adjuntos');

            // Sin sesión o por la carpeta pública no sale nada
            expect((await fetch(`${url}/${propio.cuerpo.data.id}`)).status).toBe(401);
            const guardado = await prisma.adjuntoTicket.findUniqueOrThrow({ where: { id: propio.cuerpo.data.id } });
            expect((await fetch(`${base}/${guardado.ruta}`)).status).toBe(404);

            // Quedan 3 cupos: de 6 subidas simultáneas solo entran 3
            const tanda = await Promise.all(Array.from({ length: 6 }, () => subir()));
            expect(tanda.filter((r) => r.status === 201)).toHaveLength(3);

            // El solicitante no ve los internos, pero sabe que ya no hay cupo
            const lleno = (await llamar('GET', `/tickets/${id}`)).cuerpo.data as unknown as {
                admite_adjuntos: boolean; adjuntos: unknown[];
            };
            expect(lleno).toMatchObject({ admite_adjuntos: false });
            expect(lleno.adjuntos).toHaveLength(4); // el quinto es interno

            expect((await pedir(interno.cuerpo.data.id, 'DELETE')).status).toBe(403); // ajeno
            expect((await pedir(propio.cuerpo.data.id, 'DELETE')).status).toBe(200);
            expect((await pedir(propio.cuerpo.data.id)).status).toBe(404);
            const retirado = await prisma.adjuntoTicket.findUniqueOrThrow({ where: { id: propio.cuerpo.data.id } });
            expect(retirado.retirado_por_id).toBe(vecino.id);
        } finally {
            token = admin;
            const creados = await prisma.adjuntoTicket.findMany({ where: { ticket_id: id }, select: { ruta: true } });
            await Promise.all(creados.map((a) => rm(a.ruta, { force: true })));
        }
    });

    it('contraseña temporal: bloquea, exige cambio y anula sesiones anteriores', async () => {
        const admin = token;
        const email = `nuevo-${sufijo}@prueba.pe`;
        const temporal = 'Temporal-segura-2027';
        const definitiva = 'una frase larga y propia';
        const entrar = async (password: string) => {
            token = '';
            return llamar('POST', '/auth/login', { email, password });
        };

        try {
            const corta = await llamar('POST', '/usuarios', { nombre: 'Corta', email, password: 'corta123', rol: 'TECNICO' });
            expect(corta.status).toBeGreaterThanOrEqual(400);
            const alta = await llamar('POST', '/usuarios', { nombre: 'Nuevo', email, password: temporal, rol: 'TECNICO' });
            expect(alta.status).toBe(201);

            token = (await entrar(temporal)).cuerpo.data.token;
            const anterior = token;
            expect((await llamar('GET', '/tickets')).status).toBe(403);
            expect((await llamar('GET', '/auth/me')).status).toBe(200);
            const errada = await llamar('POST', '/auth/cambiar-password', { password_actual: 'no es', password_nueva: definitiva });
            expect(errada.status).toBe(422);

            const cambio = await llamar('POST', '/auth/cambiar-password', { password_actual: temporal, password_nueva: definitiva });
            expect(cambio.status).toBe(200);
            expect((await llamar('GET', '/tickets')).status).toBe(401); // token anterior
            token = cambio.cuerpo.data.token;
            expect(token).not.toBe(anterior);
            expect((await llamar('GET', '/tickets')).status).toBe(200);
            const vigente = token;

            // El restablecimiento del administrador cierra la sesión y vuelve a exigir el cambio
            token = admin;
            expect((await llamar('PATCH', `/usuarios/${alta.cuerpo.data.id}/password`, { password: temporal })).status).toBe(200);
            token = vigente;
            expect((await llamar('GET', '/tickets')).status).toBe(401);
            token = (await entrar(temporal)).cuerpo.data.token;
            expect((await llamar('GET', '/tickets')).status).toBe(403);
        } finally {
            token = admin;
        }
    });

    it('no crea un primer administrador si ya hay uno', async () => {
        await expect(
            crearPrimerAdministrador({ email: `otro-admin-${sufijo}@prueba.pe`, nombre: 'Otro' })
        ).rejects.toThrow(/Ya existe/);
    });

    it('relojes SLA: inicio, respuesta, pausa, reclasificación, feriado y privacidad', async () => {
        const admin = token;
        const sesion = async (email: string) =>
            (await llamar('POST', '/auth/login', { email, password: clave })).cuerpo.data.token;
        const vecino = await prisma.usuario.create({
            data: { nombre: 'Plazos', email: `sla-${sufijo}@prueba.pe`, password: await bcrypt.hash(clave, 4), rol: 'SOLICITANTE', area_id: areaId },
        });
        const id = (await llamar('POST', '/tickets', { ...nuevoTicket(), solicitante_id: vecino.id })).cuerpo.data.id;
        const leer = async () => {
            const filas = await prisma.slaTicket.findMany({ where: { ticket_id: id } });
            const de = (m: string) => {
                const f = filas.find((x) => x.metrica === m);
                if (!f) throw new Error(`sin reloj ${m}`);
                return f;
            };
            return { respuesta: de('RESPUESTA'), resolucion: de('RESOLUCION') };
        };

        let r = await leer(); // impacto MEDIO y urgencia ALTA = ALTA
        expect([r.respuesta.objetivo_min, r.resolucion.objetivo_min]).toEqual([60, 480]);
        expect(r.resolucion.vence_en).not.toBeNull();

        await llamar('PATCH', `/tickets/${id}/asignar`, { tecnico_id: tecnicoId });
        expect((await leer()).respuesta.detenido_en).toBeNull(); // asignar no es responder

        try {
            token = await sesion(`tecnico-${sufijo}@prueba.pe`);
            await llamar('PATCH', `/tickets/${id}/iniciar`);
            expect((await leer()).respuesta.detenido_en).not.toBeNull();
            await llamar('PATCH', `/tickets/${id}/espera`, { motivo: 'A la espera del repuesto solicitado' });
            r = await leer();
            expect(r.resolucion.corriendo_desde).toBeNull();
            await llamar('PATCH', `/tickets/${id}/reanudar`);
            expect((await leer()).resolucion.corriendo_desde).not.toBeNull();

            token = admin;
            await llamar('PATCH', `/tickets/${id}/clasificacion`, {
                tipo: 'INCIDENTE', impacto: 'ALTO', urgencia: 'ALTA', motivo: 'Afecta toda la atención',
            });
            expect((await leer()).resolucion.objetivo_min).toBe(240);

            // Declarar no laborable el día del vencimiento lo desplaza; quitarlo lo restituye
            const antes = (await leer()).resolucion.vence_en;
            if (!antes) throw new Error('sin vencimiento');
            const dia = new Date(antes.getTime() - 5 * 3_600_000).toISOString().slice(0, 10);
            await prisma.feriado.deleteMany({ where: { fecha: new Date(`${dia}T00:00:00Z`) } });
            const alta = await llamar('POST', '/configuracion/sla/feriados', { fecha: dia, nombre: 'Prueba temporal' });
            expect(alta.status).toBe(200);
            expect((await leer()).resolucion.vence_en?.getTime()).toBeGreaterThan(antes.getTime());
            const creado = await prisma.feriado.findUniqueOrThrow({ where: { fecha: new Date(`${dia}T00:00:00Z`) } });
            await llamar('DELETE', `/configuracion/sla/feriados/${creado.id}`);
            expect((await leer()).resolucion.vence_en).toEqual(antes);

            const solapado = await llamar('PUT', '/configuracion/sla/horario', {
                franjas: [{ dia_semana: 1, inicio_min: 465, fin_min: 780 }, { dia_semana: 1, inicio_min: 700, fin_min: 900 }],
            });
            expect(solapado.status).toBeGreaterThanOrEqual(400);

            const verSla = async () => ((await llamar('GET', `/tickets/${id}`)).cuerpo.data as unknown as { sla: unknown[] }).sla;
            expect(await verSla()).toHaveLength(2);
            token = await sesion(vecino.email);
            expect(await verSla()).toHaveLength(0);
        } finally {
            token = admin;
        }
    });

    it('recorre el ciclo de un ticket hasta resolverlo', async () => {
        const { cuerpo } = await llamar('POST', '/tickets', nuevoTicket());
        const id = cuerpo.data.id;
        expect((await llamar('PATCH', `/tickets/${id}/asignar`, { tecnico_id: tecnicoId })).status).toBe(200);

        // Solo el técnico asignado atiende: se cambia de sesión
        const admin = token;
        const sesion = await llamar('POST', '/auth/login', { email: `tecnico-${sufijo}@prueba.pe`, password: clave });
        token = sesion.cuerpo.data.token;
        expect((await llamar('PATCH', `/tickets/${id}/iniciar`)).status).toBe(200);
        const fin = await llamar('PATCH', `/tickets/${id}/resolver`, {
            solucion_aplicada: 'Se reconfiguró la dirección de red del equipo',
        });
        expect(fin.cuerpo.data.estado).toBe('RESUELTO');

        // Otro técnico no puede ver ni comentar un ticket ajeno
        const correo = `otro-${sufijo}@prueba.pe`;
        await prisma.usuario.create({
            data: { nombre: 'Otro', email: correo, password: await bcrypt.hash(clave, 4), rol: 'TECNICO' },
        });
        token = (await llamar('POST', '/auth/login', { email: correo, password: clave })).cuerpo.data.token;
        expect((await llamar('GET', `/tickets/${id}`)).status).toBe(403);
        expect((await llamar('POST', `/tickets/${id}/comentarios`, { comentario: 'Intruso' })).status).toBe(403);

        // Con un equipo vinculado entra en su historial: solo lectura
        const equipo = await prisma.activo.create({
            data: {
                codigo_patrimonial: `HIS-${sufijo}`, marca: 'Marca', modelo: 'Modelo',
                categoria_id: categoriaActivoId, area_id: areaId,
            },
        });
        await prisma.ticket.update({ where: { id }, data: { activo_id: equipo.id } });
        expect((await llamar('GET', `/tickets/${id}`)).status).toBe(200);
        expect((await llamar('POST', `/tickets/${id}/comentarios`, { comentario: 'Intruso' })).status).toBe(403);
        expect((await llamar('PATCH', `/tickets/${id}/activo`, { activo_id: null })).status).toBe(403);
        token = admin;
    });

    it('no permite reactivar un activo dado de baja', async () => {
        const activo = await llamar('POST', '/activos', {
            codigo_patrimonial: `INT-${sufijo}`,
            marca: 'Marca',
            modelo: 'Modelo',
            categoria_id: categoriaActivoId,
            area_id: areaId,
        });
        expect(activo.status).toBe(201);
        const ruta = `/activos/${activo.cuerpo.data.id}/estado`;
        expect((await llamar('PATCH', ruta, { estado: 'DE_BAJA' })).status).toBe(200);
        expect((await llamar('PATCH', ruta, { estado: 'OPERATIVO' })).status).toBeGreaterThanOrEqual(400);
    });
});
