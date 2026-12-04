import { createHash } from 'node:crypto';

import type { Prisma } from '#generated/prisma/index.js';
import prisma from '#shared/config/prisma.js';

const ANIO = 2026;
const TOTAL_TICKETS = 75;
const TOTAL_MANTENIMIENTOS = 14;
const TOTAL_TRASLADOS = 7;

const AREA = {
    GM: 'faf9f69e-4791-48fe-af67-e4da56a7b6af',
    OGRH: 'e2f4e395-a51a-436b-9e12-6c25e9e0894e',
    OTIC: '4668eb39-256e-411d-80bf-f81a9bf43dc6',
    OP: '72555ac7-317c-49ac-92e7-f9833fab7563',
    SG_REN: '7a23047a-6725-4766-b642-003274d0cbb9',
    SG_FAT: '734930cd-6043-4ae7-a9c9-f9861010360f',
    SG_INF: '13673e65-50e2-4c1f-a523-1dfbf0902fe1',
    OGA: '1956009f-30b7-4ec7-91af-36d5244c3a48',
};

const USUARIO = {
    ana: '2d7fe05c-412e-487b-b740-779d94134755',
    presupuesto: '0b8b7ab6-5d4b-4162-bac1-560bc8494e3b',
    rrhh: '6ba4ca84-703e-4140-b63d-43706f1474ac',
    lucia: 'ddc4cbc9-69a9-4fdd-8e46-b85678a56a7b',
    maria: 'b5179dfe-476c-4a51-be20-63ec5374f70c',
    luis: '764a7b36-0ed4-4922-99c2-d2867bd581fa',
    yeico: 'a4ac4f2c-0d31-4164-8d90-406049eb5100',
    admin: '58f498bd-2bee-4340-be29-fd2dc46db9da',
};

const CATEGORIA_PROBLEMA = [
    'e15dbd1b-aa18-44fc-a2d4-92479aa99662',
    'b38b736a-9128-4547-ba16-6e2f933e3ca3',
    '9facd1ec-3b11-4a7d-868b-2c0ebe2abff8',
    '34a3f022-7455-4c34-ba25-23816899efae',
    'a5b6f8a4-8ff4-4eaa-a68b-2ea447e062b6',
    '2918e4d3-1995-4a77-ad2c-21fbc00c90f2',
    'c6e2c3a5-eee5-45b7-a0e2-4a4a10387bcd',
    '2abaa797-e667-43aa-a58a-80cf6bc8aad5',
] as const;

const SOLICITANTES = [
    { id: USUARIO.ana, area: AREA.SG_REN, nombre: 'Ana De Armas Huamán', activos: ['cbf4bfa2-3198-4ad8-95a9-3076d88da5d3', 'a7eb194c-ae4e-4bd6-be72-681e08583b6c'] },
    { id: USUARIO.presupuesto, area: AREA.OP, nombre: 'Carlos Ayala Ccenta', activos: ['8e63e78a-8d31-46f5-8ca3-9aef01bc6a0d'] },
    { id: USUARIO.rrhh, area: AREA.OGRH, nombre: 'Carlos Quispe Medina', activos: ['2ef61e7c-fe45-48f3-b466-5aa23f287fa3', '65740902-d176-4cb7-b0be-6466bd6cf5cc'] },
    { id: USUARIO.lucia, area: AREA.SG_FAT, nombre: 'Lucía Palomino Vargas', activos: ['6ac465bb-2dd4-4368-aee2-cc70190ec8c8', '5ef366e0-2e1a-4e16-acdd-36ab040cf860'] },
    { id: USUARIO.maria, area: AREA.SG_INF, nombre: 'María Flores Cconocc', activos: ['d88efe06-e892-4078-9648-ad372c47f094', 'e5fd1e36-e6da-409a-a0c7-f7617c0cd421'] },
] as const;

const TECNICOS = [USUARIO.yeico, USUARIO.luis] as const;
const TECNICOS_IDS: ReadonlySet<string> = new Set(TECNICOS);

const ACTIVOS_MANTENIMIENTO = [
    '6ac465bb-2dd4-4368-aee2-cc70190ec8c8',
    '5ef366e0-2e1a-4e16-acdd-36ab040cf860',
    'd88efe06-e892-4078-9648-ad372c47f094',
    'e5fd1e36-e6da-409a-a0c7-f7617c0cd421',
    '8e63e78a-8d31-46f5-8ca3-9aef01bc6a0d',
    'cbf4bfa2-3198-4ad8-95a9-3076d88da5d3',
    'a7eb194c-ae4e-4bd6-be72-681e08583b6c',
] as const;

interface TrasladoSeed {
    activoId: string;
    areaOrigen: string;
    areaDestino: string;
    usuarioDestinoId: string | null;
    fecha: Date;
}

function fechaLima(diasDesdeInicio: number, hora: number, minuto = 0): Date {
    return new Date(Date.UTC(2026, 2, 16 + diasDesdeInicio, hora + 5, minuto));
}

const TRASLADOS: TrasladoSeed[] = [
    {
        activoId: '2ef61e7c-fe45-48f3-b466-5aa23f287fa3',
        areaOrigen: AREA.OGRH,
        areaDestino: AREA.OGA,
        usuarioDestinoId: null,
        fecha: fechaLima(12, 10),
    },
    {
        activoId: '65740902-d176-4cb7-b0be-6466bd6cf5cc',
        areaOrigen: AREA.OGRH,
        areaDestino: AREA.GM,
        usuarioDestinoId: null,
        fecha: fechaLima(22, 11),
    },
    {
        activoId: '61d26165-a030-4491-8ce4-0902b33ec621',
        areaOrigen: AREA.OTIC,
        areaDestino: AREA.OGRH,
        usuarioDestinoId: USUARIO.rrhh,
        fecha: fechaLima(30, 9),
    },
    {
        activoId: '665e529f-a87c-4b33-943b-79414efcd4a9',
        areaOrigen: AREA.OTIC,
        areaDestino: AREA.SG_REN,
        usuarioDestinoId: USUARIO.ana,
        fecha: fechaLima(39, 10),
    },
    {
        activoId: '87099358-656a-4c06-bb2a-294598ab9e65',
        areaOrigen: AREA.OTIC,
        areaDestino: AREA.SG_INF,
        usuarioDestinoId: USUARIO.maria,
        fecha: fechaLima(48, 12),
    },
    {
        activoId: 'f60b48b6-2a64-46dd-bb43-ecf979243db1',
        areaOrigen: AREA.OTIC,
        areaDestino: AREA.OP,
        usuarioDestinoId: USUARIO.presupuesto,
        fecha: fechaLima(58, 9),
    },
    {
        activoId: '19f46e9c-20dd-4a33-8185-ac72e29ee782',
        areaOrigen: AREA.OTIC,
        areaDestino: AREA.SG_FAT,
        usuarioDestinoId: USUARIO.lucia,
        fecha: fechaLima(66, 11),
    },
];

const TITULOS = [
    'Problema de sincronización del correo institucional',
    'Solicitud de restablecimiento de acceso a cuenta',
    'Equipo de cómputo presenta fallas durante el uso',
    'Impresora presenta errores al procesar documentos',
    'Periférico no es reconocido por la estación de trabajo',
    'Intermitencia en la conexión de red del área',
    'Error al registrar información en el sistema institucional',
    'Actualización del sistema operativo pendiente',
];

const DESCRIPCIONES = [
    'El usuario reporta que el servicio presenta fallas recurrentes e impide completar sus actividades administrativas. Se solicita revisar la configuración y restablecer el funcionamiento.',
    'Se requiere verificar los permisos y el estado de la cuenta institucional para recuperar el acceso seguro a los recursos asignados.',
    'El equipo presenta lentitud y errores durante la jornada. Se solicita diagnóstico de hardware y revisión de los componentes principales.',
    'El dispositivo no completa correctamente los trabajos de impresión. Se solicita revisar conexión, controlador y estado de los consumibles.',
    'El accesorio dejó de responder y no aparece correctamente en el sistema. Se solicita verificar conexión, controlador y compatibilidad.',
    'Se reportan cortes de conectividad que afectan el acceso a los recursos compartidos. Se solicita revisar el punto de red y la configuración.',
    'El sistema institucional muestra un comportamiento inesperado al guardar o consultar información. Se solicita revisar el caso y validar el servicio.',
    'Se requiere revisar la actualización del sistema operativo y comprobar que los controladores y aplicaciones institucionales continúen funcionando.',
];

const SOLUCIONES = [
    'Se revisó la configuración, se corrigieron los parámetros del servicio y se realizaron pruebas con el usuario. El funcionamiento quedó restablecido.',
    'Se verificó la identidad del solicitante, se regularizaron los permisos correspondientes y se confirmó el acceso a los recursos institucionales.',
    'Se realizó diagnóstico, mantenimiento lógico y pruebas de estabilidad. El equipo quedó operativo para continuar con las labores.',
    'Se revisaron conexión y controlador, se corrigió la configuración y se efectuaron impresiones de prueba satisfactorias.',
    'Se verificó el periférico, se reinstaló el controlador correspondiente y se comprobó su reconocimiento por el sistema.',
    'Se revisó el punto de red y la configuración del adaptador. Se realizaron pruebas de conectividad y estabilidad satisfactorias.',
    'Se revisó el registro reportado, se corrigió la configuración del servicio y se validó la operación con el área solicitante.',
    'Se completó la actualización, se verificaron los controladores y se realizaron pruebas de compatibilidad con las aplicaciones utilizadas.',
];

const ESTADOS = [
    ...Array<string>(42).fill('CERRADO'),
    ...Array<string>(8).fill('RESUELTO'),
    ...Array<string>(7).fill('EN_PROGRESO'),
    ...Array<string>(4).fill('EN_ESPERA'),
    ...Array<string>(5).fill('ASIGNADO'),
    ...Array<string>(6).fill('PENDIENTE'),
    ...Array<string>(3).fill('CANCELADO'),
];

const PRIORIDADES = [
    ...Array<string>(15).fill('BAJA'),
    ...Array<string>(30).fill('MEDIA'),
    ...Array<string>(21).fill('ALTA'),
    ...Array<string>(9).fill('CRITICA'),
];

function uuidDeterminista(nombre: string): string {
    const bytes = createHash('sha1')
        .update(`SIGESTIC-SJB-DEMO-2026:${nombre}`)
        .digest()
        .subarray(0, 16);

    bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x50;
    bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;

    const hex = bytes.toString('hex');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function fechaEvento(dia: number, hora: number): Date {
    return fechaLima(Math.min(dia, 74), hora);
}

function barajarDeterminista<T>(valores: readonly T[], multiplicador: number): T[] {
    return valores.map((_, indice) => valores[(indice * multiplicador) % valores.length] as T);
}

function exigir(condicion: boolean, mensaje: string): asserts condicion {
    if (!condicion) {
        throw new Error(mensaje);
    }
}

function exigirValor<T>(valor: T | null | undefined, mensaje: string): T {
    exigir(
        valor !== null && valor !== undefined,
        mensaje,
    );

    return valor;
}

function obtenerElemento<T>(
    valores: readonly T[],
    indice: number,
    mensaje: string,
): T {
    return exigirValor(
        valores[indice],
        mensaje,
    );
}

async function validarCatalogos(tx: Prisma.TransactionClient): Promise<void> {
    const [areas, usuarios, categoriasActivos, categoriasProblemas, activos] = await Promise.all([
        tx.area.count(),
        tx.usuario.count(),
        tx.categoriaActivo.count(),
        tx.categoriaProblema.count(),
        tx.activo.count(),
    ]);

    exigir(areas === 34, `Se esperaban 34 áreas institucionales; se encontraron ${areas}.`);
    exigir(usuarios === 8, `Se esperaban 8 usuarios institucionales; se encontraron ${usuarios}.`);
    exigir(categoriasActivos === 7, `Se esperaban 7 categorías de activos; se encontraron ${categoriasActivos}.`);
    exigir(categoriasProblemas === 8, `Se esperaban 8 categorías de problemas; se encontraron ${categoriasProblemas}.`);
    exigir(activos === 14, `Se esperaban 14 activos institucionales; se encontraron ${activos}.`);

    const idsUsuarios = [...Object.values(USUARIO)];

    const usuariosEncontrados = await tx.usuario.findMany({
        where: { id: { in: idsUsuarios } },
        select: { id: true, rol: true, activo: true },
    });

    exigir(usuariosEncontrados.length === 8, 'No se encontraron todos los usuarios esperados.');
    exigir(usuariosEncontrados.every((usuario) => usuario.activo), 'Hay usuarios institucionales inactivos.');

    const admin = usuariosEncontrados.find((usuario) => usuario.id === USUARIO.admin);
    exigir(admin?.rol === 'ADMINISTRADOR', 'El usuario administrador no tiene el rol esperado.');

    const tecnicos = usuariosEncontrados.filter((usuario) => TECNICOS_IDS.has(usuario.id));

    exigir(
        tecnicos.length === 2 && tecnicos.every((usuario) => usuario.rol === 'TECNICO'),
        'Los técnicos institucionales no coinciden con lo esperado.',
    );
}

function construirTickets(): {
    tickets: Prisma.TicketCreateManyInput[];
    seguimientos: Prisma.SeguimientoTicketCreateManyInput[];
    evaluaciones: Prisma.EvaluacionCreateManyInput[];
    notificaciones: Prisma.NotificacionCreateManyInput[];
    idsTickets: string[];
} {
    const estados = barajarDeterminista(ESTADOS, 29);
    const prioridades = barajarDeterminista(PRIORIDADES, 17);

    const tickets: Prisma.TicketCreateManyInput[] = [];
    const seguimientos: Prisma.SeguimientoTicketCreateManyInput[] = [];
    const evaluaciones: Prisma.EvaluacionCreateManyInput[] = [];
    const notificaciones: Prisma.NotificacionCreateManyInput[] = [];

    for (let indice = 0; indice < TOTAL_TICKETS; indice += 1) {
        const numero = indice + 1;

        const estado = estados[indice];
        const prioridad = prioridades[indice];

        exigir(
            estado !== undefined && prioridad !== undefined,
            `No se encontraron el estado y la prioridad para el ticket ${numero}.`,
        );

        const solicitante = obtenerElemento(
            SOLICITANTES,
            (indice * 3) % SOLICITANTES.length,
            `No existe un solicitante para el ticket ${numero}.`,
        );

        const categoriaIndice = (indice * 5) % CATEGORIA_PROBLEMA.length;

        const tecnico = obtenerElemento(
            TECNICOS,
            indice % TECNICOS.length,
            `No existe un técnico para el ticket ${numero}.`,
        );

        const diaCreacion = Math.floor((indice * 70) / (TOTAL_TICKETS - 1));
        const fechaCreacion = fechaEvento(diaCreacion, 8 + (indice % 4));

        const activosDisponibles = solicitante.activos.filter((activoId) => {
            const traslado = TRASLADOS.find((item) => item.activoId === activoId);
            return !traslado || fechaCreacion < traslado.fecha;
        });

        const activoId = indice % 3 === 0 || activosDisponibles.length === 0
            ? null
            : obtenerElemento(
                activosDisponibles,
                indice % activosDisponibles.length,
                `No existe un activo disponible para el ticket ${numero}.`,
            );

        const fechaAsignacion = ['ASIGNADO', 'EN_PROGRESO', 'EN_ESPERA', 'RESUELTO', 'CERRADO'].includes(estado)
            ? fechaEvento(diaCreacion, 17)
            : null;

        const fechaInicio = ['EN_PROGRESO', 'EN_ESPERA', 'RESUELTO', 'CERRADO'].includes(estado)
            ? fechaEvento(diaCreacion + 1, 10)
            : null;

        const fechaResolucion = ['RESUELTO', 'CERRADO'].includes(estado)
            ? fechaEvento(diaCreacion + 2, 14)
            : null;

        const fechaCierre = estado === 'CERRADO'
            ? fechaEvento(diaCreacion + 2, 18)
            : null;

        const fechaActualizacion = fechaCierre ?? fechaResolucion ?? (
            estado === 'EN_ESPERA' ? fechaEvento(diaCreacion + 1, 15) :
                estado === 'EN_PROGRESO'
                    ? exigirValor(fechaInicio, 'Falta la fecha de inicio del ticket.')
                    : estado === 'ASIGNADO'
                        ? exigirValor(fechaAsignacion, 'Falta la fecha de asignación del ticket.')
                        : estado === 'CANCELADO'
                            ? fechaEvento(diaCreacion, 17)
                            : fechaCreacion
        );

        const ticketId = uuidDeterminista(`ticket:${numero}`);

        const titulo = `${obtenerElemento(
            TITULOS,
            categoriaIndice,
            `No existe un título para la categoría ${categoriaIndice}.`,
        )} - ${solicitante.nombre.split(' ')[0]}`;

        const descripcion = `${obtenerElemento(
            DESCRIPCIONES,
            categoriaIndice,
            `No existe una descripción para la categoría ${categoriaIndice}.`,
        )} Área solicitante: ${solicitante.nombre}.`;

        const esFinalizado = estado === 'RESUELTO' || estado === 'CERRADO';

        tickets.push({
            id: ticketId,
            numero_ticket: `TIC-${ANIO}-${String(numero).padStart(4, '0')}`,
            titulo,
            descripcion,
            prioridad: prioridad as Prisma.TicketCreateManyInput['prioridad'],
            estado: estado as NonNullable<Prisma.TicketCreateManyInput['estado']>,
            fecha_creacion: fechaCreacion,
            fecha_actualizacion: fechaActualizacion,
            fecha_asignacion: fechaAsignacion,
            fecha_inicio_atencion: fechaInicio,
            fecha_resolucion: fechaResolucion,
            tiempo_atencion_min: esFinalizado && fechaInicio && fechaResolucion
                ? Math.max(1, Math.round((fechaResolucion.getTime() - fechaInicio.getTime()) / 60000))
                : null,
            solucion_aplicada: esFinalizado
                ? obtenerElemento(SOLUCIONES, categoriaIndice, 'Falta la solución de la categoría.')
                : null,
            solicitante_id: solicitante.id,
            tecnico_id: ['PENDIENTE', 'CANCELADO'].includes(estado) ? null : tecnico,
            activo_id: activoId,
            categoria_id: obtenerElemento(
                CATEGORIA_PROBLEMA,
                categoriaIndice,
                'Falta el identificador de la categoría del ticket.',
            ),
            area_id: solicitante.area,
        });

        const agregarSeguimiento = (
            sufijo: string,
            tipo: string,
            usuarioId: string,
            fecha: Date,
            comentario: string,
            estadoAnterior: string | null,
            estadoNuevo: string | null,
        ): void => {
            seguimientos.push({
                id: uuidDeterminista(`seguimiento:${numero}:${sufijo}`),
                tipo_accion: tipo as Prisma.SeguimientoTicketCreateManyInput['tipo_accion'],
                comentario,
                estado_anterior: estadoAnterior === null
                    ? null
                    : estadoAnterior as NonNullable<Prisma.SeguimientoTicketCreateManyInput['estado_anterior']>,
                estado_nuevo: estadoNuevo === null
                    ? null
                    : estadoNuevo as NonNullable<Prisma.SeguimientoTicketCreateManyInput['estado_nuevo']>,
                es_publico: true,
                fecha,
                ticket_id: ticketId,
                usuario_id: usuarioId,
            });
        };

        agregarSeguimiento(
            'creacion',
            'CREACION',
            solicitante.id,
            fechaCreacion,
            'Ticket registrado en el sistema.',
            null,
            'PENDIENTE',
        );

        const notificar = (
            sufijo: string,
            tipo: string,
            destinatarioId: string,
            fecha: Date,
            tituloNotificacion: string,
            mensaje: string,
        ): void => {
            notificaciones.push({
                id: uuidDeterminista(`notificacion:ticket:${numero}:${sufijo}`),
                tipo: tipo as Prisma.NotificacionCreateManyInput['tipo'],
                titulo: tituloNotificacion,
                mensaje,
                leida: indice % 4 === 0,
                fecha_lectura: indice % 4 === 0
                    ? new Date(fecha.getTime() + 60 * 60 * 1000)
                    : null,
                enviar_email: false,
                estado_email: 'PENDIENTE',
                error_mensaje: null,
                fecha_envio: null,
                fecha_creacion: fecha,
                ticket_id: ticketId,
                mantenimiento_id: null,
                destinatario_id: destinatarioId,
            });
        };

        notificar(
            'creacion',
            'CREACION_TICKET',
            solicitante.id,
            fechaCreacion,
            'Ticket registrado',
            `Se registró el ticket TIC-${ANIO}-${String(numero).padStart(4, '0')}.`,
        );

        if (fechaAsignacion) {
            agregarSeguimiento(
                'asignacion',
                'ASIGNACION',
                USUARIO.admin,
                fechaAsignacion,
                'Ticket asignado al equipo técnico para su atención.',
                'PENDIENTE',
                'ASIGNADO',
            );

            notificar(
                'asignacion',
                'ASIGNACION_TICKET',
                tecnico,
                fechaAsignacion,
                'Ticket asignado',
                `Se te asignó el ticket TIC-${ANIO}-${String(numero).padStart(4, '0')}.`,
            );
        }

        if (fechaInicio) {
            agregarSeguimiento(
                'inicio',
                'CAMBIO_ESTADO',
                tecnico,
                fechaInicio,
                'El técnico inició la atención del requerimiento.',
                'ASIGNADO',
                'EN_PROGRESO',
            );

            notificar(
                'inicio',
                'CAMBIO_ESTADO',
                solicitante.id,
                fechaInicio,
                'Atención iniciada',
                `El ticket TIC-${ANIO}-${String(numero).padStart(4, '0')} está en atención.`,
            );
        }

        if (estado === 'EN_ESPERA') {
            const fechaEspera = fechaEvento(diaCreacion + 1, 15);

            agregarSeguimiento(
                'espera',
                'CAMBIO_ESTADO',
                tecnico,
                fechaEspera,
                'La atención queda en espera por coordinación o disponibilidad de un recurso necesario.',
                'EN_PROGRESO',
                'EN_ESPERA',
            );

            notificar(
                'espera',
                'CAMBIO_ESTADO',
                solicitante.id,
                fechaEspera,
                'Ticket en espera',
                `El ticket TIC-${ANIO}-${String(numero).padStart(4, '0')} quedó temporalmente en espera.`,
            );
        }

        if (fechaResolucion) {
            agregarSeguimiento(
                'resolucion',
                'RESOLUCION',
                tecnico,
                fechaResolucion,
                obtenerElemento(
                    SOLUCIONES,
                    categoriaIndice,
                    'Falta la solución de la categoría del ticket.',
                ),
                'EN_PROGRESO',
                'RESUELTO',
            );

            notificar(
                'resolucion',
                'RESOLUCION_TICKET',
                solicitante.id,
                fechaResolucion,
                'Ticket resuelto',
                `Se registró la solución del ticket TIC-${ANIO}-${String(numero).padStart(4, '0')}.`,
            );
        }

        if (estado === 'CERRADO' && fechaCierre) {
            agregarSeguimiento(
                'evaluacion',
                'EVALUACION',
                solicitante.id,
                fechaCierre,
                'El solicitante confirmó la atención y cerró el ticket.',
                'RESUELTO',
                'CERRADO',
            );

            evaluaciones.push({
                id: uuidDeterminista(`evaluacion:${numero}`),
                calificacion: 3 + (indice % 3),
                comentario: indice % 2 === 0
                    ? 'La atención permitió restablecer el servicio y continuar con las actividades del área.'
                    : 'Se atendió el requerimiento y se explicó al usuario la solución aplicada.',
                fecha: fechaCierre,
                ticket_id: ticketId,
                solicitante_id: solicitante.id,
            });

            notificar(
                'cierre',
                'CIERRE_TICKET',
                solicitante.id,
                fechaCierre,
                'Ticket cerrado',
                `El ticket TIC-${ANIO}-${String(numero).padStart(4, '0')} fue cerrado.`,
            );
        }

        if (estado === 'CANCELADO') {
            const fechaCancelacion = fechaEvento(diaCreacion, 17);

            agregarSeguimiento(
                'cancelacion',
                'CAMBIO_ESTADO',
                USUARIO.admin,
                fechaCancelacion,
                'Solicitud cancelada por duplicidad o porque el requerimiento dejó de ser necesario.',
                'PENDIENTE',
                'CANCELADO',
            );

            notificar(
                'cancelacion',
                'CAMBIO_ESTADO',
                solicitante.id,
                fechaCancelacion,
                'Ticket cancelado',
                `El ticket TIC-${ANIO}-${String(numero).padStart(4, '0')} fue cancelado.`,
            );
        }
    }

    return {
        tickets,
        seguimientos,
        evaluaciones,
        notificaciones,
        idsTickets: tickets.map((ticket) =>
            exigirValor(ticket.id, 'Un ticket generado no tiene identificador.'),
        ),
    };
}

function construirMantenimientos(): {
    mantenimientos: Prisma.MantenimientoCreateManyInput[];
    notificaciones: Prisma.NotificacionCreateManyInput[];
    ids: string[];
} {
    const mantenimientos: Prisma.MantenimientoCreateManyInput[] = [];
    const notificaciones: Prisma.NotificacionCreateManyInput[] = [];

    const estadosSegundaRonda = [
        'EN_EJECUCION',
        'EN_EJECUCION',
        'PROGRAMADO',
        'PROGRAMADO',
        'CANCELADO',
        'FINALIZADO',
        'FINALIZADO',
    ];

    for (let indiceActivo = 0; indiceActivo < ACTIVOS_MANTENIMIENTO.length; indiceActivo += 1) {
        const activoId = obtenerElemento(
            ACTIVOS_MANTENIMIENTO,
            indiceActivo,
            `No existe el activo de mantenimiento en la posición ${indiceActivo}.`,
        );

        for (let ronda = 0; ronda < 2; ronda += 1) {
            const indice = indiceActivo * 2 + ronda;

            const estado = ronda === 0
                ? 'FINALIZADO'
                : obtenerElemento(
                    estadosSegundaRonda,
                    indiceActivo,
                    `No existe el estado de mantenimiento para el activo ${activoId}.`,
                );

            const fechaProgramada = fechaLima(5 + indice * 4, 9 + (indice % 5));
            const fechaRealizada = estado === 'FINALIZADO'
                ? fechaLima(7 + indice * 4, 15)
                : null;

            const tecnico = obtenerElemento(
                TECNICOS,
                indice % TECNICOS.length,
                `No existe un técnico para el mantenimiento ${indice + 1}.`,
            );

            const mantenimientoId = uuidDeterminista(`mantenimiento:${indice + 1}`);

            mantenimientos.push({
                id: mantenimientoId,
                tipo: indice % 2 === 0 ? 'PREVENTIVO' : 'CORRECTIVO',
                descripcion: indice % 2 === 0
                    ? 'Mantenimiento preventivo, limpieza, revisión de componentes y pruebas de funcionamiento del equipo.'
                    : 'Mantenimiento correctivo para diagnosticar y corregir la incidencia reportada en el equipo.',
                fecha_programada: fechaProgramada,
                fecha_realizada: fechaRealizada,
                estado: estado as NonNullable<Prisma.MantenimientoCreateManyInput['estado']>,
                observaciones: estado === 'CANCELADO'
                    ? 'Actividad cancelada por reprogramación institucional y coordinación con el área usuaria.'
                    : estado === 'EN_EJECUCION'
                        ? 'Actividad iniciada; el equipo permanece bajo intervención técnica.'
                        : estado === 'FINALIZADO'
                            ? 'Actividad concluida y equipo verificado con pruebas funcionales.'
                            : 'Actividad programada y pendiente de ejecución.',
                activo_id: activoId,
                tecnico_id: tecnico,
                programado_por_id: USUARIO.admin,
            });

            notificaciones.push({
                id: uuidDeterminista(`notificacion:mantenimiento:${indice + 1}:asignado`),
                tipo: 'MANTENIMIENTO_ASIGNADO',
                titulo: 'Mantenimiento asignado',
                mensaje: `Se te asignó un mantenimiento ${indice % 2 === 0 ? 'preventivo' : 'correctivo'} para un activo institucional.`,
                leida: indice % 3 === 0,
                fecha_lectura: indice % 3 === 0 ? fechaLima(8 + indice * 4, 18) : null,
                enviar_email: false,
                estado_email: 'PENDIENTE',
                error_mensaje: null,
                fecha_envio: null,
                fecha_creacion: fechaProgramada,
                ticket_id: null,
                mantenimiento_id: mantenimientoId,
                destinatario_id: tecnico,
            });

            if (estado === 'FINALIZADO' && fechaRealizada) {
                notificaciones.push({
                    id: uuidDeterminista(`notificacion:mantenimiento:${indice + 1}:completado`),
                    tipo: 'MANTENIMIENTO_COMPLETADO',
                    titulo: 'Mantenimiento completado',
                    mensaje: 'El mantenimiento programado fue finalizado y el activo quedó disponible.',
                    leida: true,
                    fecha_lectura: fechaRealizada,
                    enviar_email: false,
                    estado_email: 'PENDIENTE',
                    error_mensaje: null,
                    fecha_envio: null,
                    fecha_creacion: fechaRealizada,
                    ticket_id: null,
                    mantenimiento_id: mantenimientoId,
                    destinatario_id: USUARIO.admin,
                });
            }
        }
    }

    return {
        mantenimientos,
        notificaciones,
        ids: mantenimientos.map((mantenimiento) =>
            exigirValor(mantenimiento.id, 'Un mantenimiento generado no tiene identificador.'),
        ),
    };
}

function construirTraslados(): Prisma.TrasladoCreateManyInput[] {
    return TRASLADOS.map((traslado, indice) => ({
        id: uuidDeterminista(`traslado:${indice + 1}`),
        fecha_traslado: traslado.fecha,
        motivo: 'Reasignación de equipo para atender necesidades operativas y optimizar los recursos tecnológicos municipales.',
        activo_id: traslado.activoId,
        origen_area_id: traslado.areaOrigen,
        destino_area_id: traslado.areaDestino,
        usuario_autoriza_id: USUARIO.admin,
    }));
}

async function validarConflictos(
    tx: Prisma.TransactionClient,
    datosTickets: ReturnType<typeof construirTickets>,
    datosMantenimientos: ReturnType<typeof construirMantenimientos>,
    datosTraslados: Prisma.TrasladoCreateManyInput[],
    notificaciones: Prisma.NotificacionCreateManyInput[],
): Promise<void> {
    const ticketIds = datosTickets.tickets.map((item) =>
        exigirValor(item.id, 'Un ticket no tiene identificador.'),
    );

    const numeros = datosTickets.tickets.map((item) => item.numero_ticket);

    const seguimientoIds = datosTickets.seguimientos.map((item) =>
        exigirValor(item.id, 'Un seguimiento no tiene identificador.'),
    );

    const evaluacionIds = datosTickets.evaluaciones.map((item) =>
        exigirValor(item.id, 'Una evaluación no tiene identificador.'),
    );

    const mantenimientoIds = datosMantenimientos.mantenimientos.map((item) =>
        exigirValor(item.id, 'Un mantenimiento no tiene identificador.'),
    );

    const trasladoIds = datosTraslados.map((item) =>
        exigirValor(item.id, 'Un traslado no tiene identificador.'),
    );

    const notificacionIds = notificaciones.map((item) =>
        exigirValor(item.id, 'Una notificación no tiene identificador.'),
    );

    const [
        ticketsExistentes,
        seguimientosExistentes,
        evaluacionesExistentes,
        mantenimientosExistentes,
        trasladosExistentes,
        notificacionesExistentes,
    ] = await Promise.all([
        tx.ticket.count({
            where: {
                OR: [
                    { id: { in: ticketIds } },
                    { numero_ticket: { in: numeros } },
                ],
            },
        }),
        tx.seguimientoTicket.count({
            where: {
                OR: [
                    { id: { in: seguimientoIds } },
                    { ticket_id: { in: ticketIds } },
                ],
            },
        }),
        tx.evaluacion.count({
            where: {
                OR: [
                    { id: { in: evaluacionIds } },
                    { ticket_id: { in: ticketIds } },
                ],
            },
        }),
        tx.mantenimiento.count({
            where: { id: { in: mantenimientoIds } },
        }),
        tx.traslado.count({
            where: { id: { in: trasladoIds } },
        }),
        tx.notificacion.count({
            where: {
                OR: [
                    { id: { in: notificacionIds } },
                    { ticket_id: { in: ticketIds } },
                    { mantenimiento_id: { in: mantenimientoIds } },
                ],
            },
        }),
    ]);

    const registrosDemoExistentes =
        ticketsExistentes +
        seguimientosExistentes +
        evaluacionesExistentes +
        mantenimientosExistentes +
        trasladosExistentes +
        notificacionesExistentes;

    exigir(
        registrosDemoExistentes === 0,
        `Se detectaron ${registrosDemoExistentes} registros relacionados con una ejecución demo previa. No se insertó ni modificó ningún registro. Verifica la base de datos antes de continuar.`,
    );

    const idsActivosTrasladados = TRASLADOS.map((item) => item.activoId);

    const activos = await tx.activo.findMany({
        where: { id: { in: idsActivosTrasladados } },
        select: {
            id: true,
            area_id: true,
            usuario_asignado_id: true,
        },
    });

    exigir(
        activos.length === TOTAL_TRASLADOS,
        'No se encontraron todos los activos previstos para los traslados.',
    );

    for (const traslado of TRASLADOS) {
        const activo = activos.find((item) => item.id === traslado.activoId);

        exigir(
            activo !== undefined,
            `No se encontró el activo ${traslado.activoId}.`,
        );

        exigir(
            activo.area_id === traslado.areaOrigen,
            `El activo ${traslado.activoId} no está en su área de origen. Se aborta para proteger el inventario.`,
        );
    }

    const usuariosDestinoIds = [
        ...new Set(
            TRASLADOS
                .map((item) => item.usuarioDestinoId)
                .filter((id): id is string => id !== null),
        ),
    ];

    const usuariosDestino = await tx.usuario.findMany({
        where: {
            id: { in: usuariosDestinoIds },
        },
        select: {
            id: true,
            area_id: true,
            activo: true,
        },
    });

    for (const traslado of TRASLADOS) {
        if (traslado.usuarioDestinoId === null) {
            continue;
        }

        const usuario = usuariosDestino.find(
            (item) => item.id === traslado.usuarioDestinoId,
        );

        exigir(
            usuario !== undefined,
            `No existe el usuario receptor del traslado del activo ${traslado.activoId}.`,
        );

        exigir(
            usuario.activo && usuario.area_id === traslado.areaDestino,
            `El usuario receptor del activo ${traslado.activoId} no está activo o no pertenece al área de destino.`,
        );
    }

    const activosMantenimiento = await tx.activo.findMany({
        where: { id: { in: [...ACTIVOS_MANTENIMIENTO] } },
        select: { id: true, estado: true },
    });

    exigir(
        activosMantenimiento.length === ACTIVOS_MANTENIMIENTO.length,
        'No se encontraron todos los activos previstos para mantenimiento.',
    );

    for (const activo of activosMantenimiento) {
        exigir(
            activo.estado === 'OPERATIVO' ||
            activo.estado === 'EN_MANTENIMIENTO',
            `El activo ${activo.id} tiene un estado manual (${activo.estado}) incompatible con el seed demo.`,
        );
    }

    const mantenimientosAjeno = await tx.mantenimiento.findMany({
        where: {
            activo_id: { in: [...ACTIVOS_MANTENIMIENTO] },
            estado: { in: ['PROGRAMADO', 'EN_EJECUCION'] },
        },
        select: { id: true, activo_id: true },
    });

    exigir(
        mantenimientosAjeno.length === 0,
        'Hay mantenimientos activos ajenos al seed en los activos seleccionados. No se modificó nada.',
    );
}

async function main(): Promise<void> {
    const datosTickets = construirTickets();
    const datosMantenimientos = construirMantenimientos();
    const datosTraslados = construirTraslados();

    exigir(datosTickets.tickets.length === 75, 'La generación de tickets no produjo 75 registros.');
    exigir(datosTickets.evaluaciones.length === 42, 'La generación no produjo 42 evaluaciones.');
    exigir(datosMantenimientos.mantenimientos.length === TOTAL_MANTENIMIENTOS, 'La generación no produjo 14 mantenimientos.');
    exigir(datosTraslados.length === TOTAL_TRASLADOS, 'La generación no produjo 7 traslados.');

    const notificaciones = [
        ...datosTickets.notificaciones,
        ...datosMantenimientos.notificaciones,
    ];

    await prisma.$transaction(async (tx) => {
        await validarCatalogos(tx);

        await validarConflictos(
            tx,
            datosTickets,
            datosMantenimientos,
            datosTraslados,
            notificaciones,
        );

        await tx.ticket.createMany({
            data: datosTickets.tickets,
        });

        await tx.seguimientoTicket.createMany({
            data: datosTickets.seguimientos,
        });

        await tx.evaluacion.createMany({
            data: datosTickets.evaluaciones,
        });

        await tx.mantenimiento.createMany({
            data: datosMantenimientos.mantenimientos,
        });

        await tx.traslado.createMany({
            data: datosTraslados,
        });

        for (const traslado of TRASLADOS) {
            const resultado = await tx.activo.updateMany({
                where: {
                    id: traslado.activoId,
                    area_id: traslado.areaOrigen,
                },
                data: {
                    area_id: traslado.areaDestino,
                    usuario_asignado_id: traslado.usuarioDestinoId,
                },
            });

            exigir(
                resultado.count === 1,
                `No se pudo actualizar correctamente el activo ${traslado.activoId} durante el traslado.`,
            );
        }

        const activosEnMantenimiento = [
            ACTIVOS_MANTENIMIENTO[0],
            ACTIVOS_MANTENIMIENTO[1],
        ];

        await tx.activo.updateMany({
            where: {
                id: { in: [...activosEnMantenimiento] },
                estado: 'OPERATIVO',
            },
            data: { estado: 'EN_MANTENIMIENTO' },
        });

        await tx.notificacion.createMany({
            data: notificaciones,
        });

        await tx.$executeRaw`
            INSERT INTO "ticket_contador" ("anio", "ultimo")
            VALUES (${ANIO}, ${TOTAL_TICKETS})
            ON CONFLICT ("anio")
            DO UPDATE SET "ultimo" = GREATEST("ticket_contador"."ultimo", EXCLUDED."ultimo")
        `;

        const [
            tickets,
            seguimientos,
            evaluaciones,
            mantenimientos,
            traslados,
            notifs,
        ] = await Promise.all([
            tx.ticket.count({
                where: {
                    numero_ticket: {
                        in: datosTickets.tickets.map((ticket) => ticket.numero_ticket),
                    },
                },
            }),
            tx.seguimientoTicket.count({
                where: { ticket_id: { in: datosTickets.idsTickets } },
            }),
            tx.evaluacion.count({
                where: { ticket_id: { in: datosTickets.idsTickets } },
            }),
            tx.mantenimiento.count({
                where: { id: { in: datosMantenimientos.ids } },
            }),
            tx.traslado.count({
                where: {
                    id: {
                        in: datosTraslados.map((traslado) =>
                            exigirValor(traslado.id, 'Un traslado no tiene identificador.'),
                        ),
                    },
                },
            }),
            tx.notificacion.count({
                where: {
                    id: {
                        in: notificaciones.map((notificacion) =>
                            exigirValor(notificacion.id, 'Una notificación no tiene identificador.'),
                        ),
                    },
                },
            }),
        ]);

        exigir(tickets === 75, `Verificación final: se esperaban 75 tickets y se encontraron ${tickets}.`);
        exigir(seguimientos === datosTickets.seguimientos.length, 'La cantidad de seguimientos no coincide con la generada.');
        exigir(evaluaciones === 42, `Verificación final: se esperaban 42 evaluaciones y se encontraron ${evaluaciones}.`);
        exigir(mantenimientos === 14, `Verificación final: se esperaban 14 mantenimientos y se encontraron ${mantenimientos}.`);
        exigir(traslados === 7, `Verificación final: se esperaban 7 traslados y se encontraron ${traslados}.`);
        exigir(notifs === notificaciones.length, 'La cantidad de notificaciones no coincide con la generada.');

        const numerosTicket = datosTickets.tickets.map((ticket) => ticket.numero_ticket);

        const conteosEstados = await Promise.all(
            ['CERRADO', 'RESUELTO', 'EN_PROGRESO', 'EN_ESPERA', 'ASIGNADO', 'PENDIENTE', 'CANCELADO'].map(async (estado) => ({
                estado,
                cantidad: await tx.ticket.count({
                    where: {
                        numero_ticket: { in: numerosTicket },
                        estado: estado as NonNullable<Prisma.TicketWhereInput['estado']>,
                    },
                }),
            })),
        );

        const esperados: Record<string, number> = {
            CERRADO: 42,
            RESUELTO: 8,
            EN_PROGRESO: 7,
            EN_ESPERA: 4,
            ASIGNADO: 5,
            PENDIENTE: 6,
            CANCELADO: 3,
        };

        for (const conteo of conteosEstados) {
            exigir(
                conteo.cantidad === esperados[conteo.estado],
                `Distribución incorrecta para ${conteo.estado}: ${conteo.cantidad}.`,
            );
        }

        const conteosPrioridades = await Promise.all(
            ['BAJA', 'MEDIA', 'ALTA', 'CRITICA'].map(async (prioridad) => ({
                prioridad,
                cantidad: await tx.ticket.count({
                    where: {
                        numero_ticket: { in: numerosTicket },
                        prioridad: prioridad as NonNullable<Prisma.TicketWhereInput['prioridad']>,
                    },
                }),
            })),
        );

        const prioridadesEsperadas: Record<string, number> = {
            BAJA: 15,
            MEDIA: 30,
            ALTA: 21,
            CRITICA: 9,
        };

        for (const conteo of conteosPrioridades) {
            exigir(
                conteo.cantidad === prioridadesEsperadas[conteo.prioridad],
                `Distribución incorrecta para prioridad ${conteo.prioridad}: ${conteo.cantidad}.`,
            );
        }

        const activosTrasladados = await tx.activo.findMany({
            where: {
                id: { in: TRASLADOS.map((item) => item.activoId) },
            },
            select: {
                id: true,
                area_id: true,
                usuario_asignado_id: true,
            },
        });

        for (const traslado of TRASLADOS) {
            const activo = activosTrasladados.find(
                (item) => item.id === traslado.activoId,
            );

            exigir(
                activo?.area_id === traslado.areaDestino &&
                activo.usuario_asignado_id === traslado.usuarioDestinoId,
                `La verificación final del traslado del activo ${traslado.activoId} no coincide con lo esperado.`,
            );
        }

        const cantidadActivosEnMantenimiento = await tx.activo.count({
            where: {
                id: { in: [...activosEnMantenimiento] },
                estado: 'EN_MANTENIMIENTO',
            },
        });

        exigir(
            cantidadActivosEnMantenimiento === activosEnMantenimiento.length,
            'Los activos seleccionados no quedaron correctamente en estado EN_MANTENIMIENTO.',
        );

        const notificacionesSinEnvio = await tx.notificacion.count({
            where: {
                id: {
                    in: notificaciones.map((item) =>
                        exigirValor(item.id, 'Una notificación no tiene identificador.'),
                    ),
                },
                enviar_email: false,
                estado_email: 'PENDIENTE',
                fecha_envio: null,
                error_mensaje: null,
            },
        });

        exigir(
            notificacionesSinEnvio === notificaciones.length,
            'Hay notificaciones con una configuración de correo diferente de la esperada.',
        );

        const contadorAnual = await tx.$queryRaw<{ ultimo: number }[]>`
            SELECT "ultimo"
            FROM "ticket_contador"
            WHERE "anio" = ${ANIO}
        `;

        const registroContador = contadorAnual[0];

        exigir(
            contadorAnual.length === 1 &&
            registroContador !== undefined &&
            registroContador.ultimo >= TOTAL_TICKETS,
            'El contador anual no quedó sincronizado correctamente.',
        );
    }, {
        maxWait: 15000,
        timeout: 120000,
    });

    process.stdout.write([
        '',
        '========== SEED DEMO COMPLETADO ==========',
        'Tickets: 75 (42 CERRADO, 8 RESUELTO, 7 EN_PROGRESO, 4 EN_ESPERA, 5 ASIGNADO, 6 PENDIENTE, 3 CANCELADO)',
        'Prioridades: 15 BAJA, 30 MEDIA, 21 ALTA, 9 CRITICA',
        'Evaluaciones: 42',
        'Mantenimientos: 14',
        'Traslados: 7',
        `Notificaciones: ${notificaciones.length}`,
        'Contador anual TIC-2026: al menos 75',
        'Los datos se confirmaron dentro de una única transacción.',
        '',
    ].join('\n'));
}

main()
    .catch((error: unknown) => {
        console.error('\nERROR EN SEED DEMO. La transacción fue revertida.');
        console.error(error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });

// Para ejecutar:
// pnpm --filter api exec tsx prisma/seed-demo.ts
