
import { createHash } from 'node:crypto';

import type { Prisma } from '#generated/prisma/index.js';
import prisma from '#shared/config/prisma.js';
import { MATRIZ_PRIORIDAD } from '#modules/ticket/ticket.prioridad.js';

// Las semillas usan claves conocidas: nunca en producción
if (process.env.NODE_ENV === 'production') {
  throw new Error('Las semillas no se ejecutan en producción. Usa: pnpm --filter api crear-admin');
}

const ANIO = 2026;
const TOTAL_TICKETS = 75;
const TOTAL_MANTENIMIENTOS = 14;
const TOTAL_TRASLADOS = 2;

/**
 * Claves institucionales estables.
 * No se utilizan UUID generados por la base de datos.
 */
const AREA = {
    GM: 'GM',
    OGRH: 'OGRH',
    OTIC: 'OTIC',
    OP: 'OP',
    SG_REN: 'SG-REN',
    SG_FAT: 'SG-FAT',
    SG_INF: 'SG-INF',
    OGA: 'OGA',
} as const;

const USUARIO = {
    ana: 'ana.rentas@sjb.gob.pe',
    presupuesto: 'carlos.presupuesto@sjb.gob.pe',
    rrhh: 'carlos.rrhh@sjb.gob.pe',
    lucia: 'lucia.fiscalizacion@sjb.gob.pe',
    maria: 'maria.infraestructura@sjb.gob.pe',
    luis: 'luis.soporte@sjb.gob.pe',
    yeico: 'yeico.soporte@sjb.gob.pe',
    admin: 'admin.ti@sjb.gob.pe',
} as const;

const CATEGORIA_PROBLEMA = [
    'Hardware',
    'Software y sistema operativo',
    'Red y conectividad',
    'Impresoras y escáneres',
    'Sistemas y aplicaciones institucionales',
    'Correo electrónico',
    'Cuentas y permisos de usuario',
    'Periféricos y accesorios',
] as const;

const ACTIVO = {
    soporteYeico: 'SJB-TI-001',
    soporteLuis: 'SJB-TI-002',
    laptopAdmin: 'SJB-TI-003',
    servidor: 'SJB-TI-004',
    switch: 'SJB-TI-005',
    rentasComputadora: 'SJB-REN-001',
    rentasImpresora: 'SJB-REN-002',
    rrhhComputadora: 'SJB-RH-001',
    rrhhEscaner: 'SJB-RH-002',
    infraestructuraLaptop: 'SJB-INF-001',
    infraestructuraImpresora: 'SJB-INF-002',
    presupuestoComputadora: 'SJB-PRE-001',
    fiscalizacionComputadora: 'SJB-FIS-001',
    fiscalizacionProyector: 'SJB-FIS-002',
} as const;

interface CatalogosDemo {
    areas: Record<keyof typeof AREA, string>;
    usuarios: Record<keyof typeof USUARIO, string>;
    categoriasProblema: string[];
    activos: Record<keyof typeof ACTIVO, string>;
}

const SOLICITANTES = [
    {
        usuario: 'ana',
        area: 'SG_REN',
        nombre: 'Ana De Armas Huamán',
        activos: ['rentasComputadora', 'rentasImpresora'],
    },
    {
        usuario: 'presupuesto',
        area: 'OP',
        nombre: 'Carlos Ayala Ccenta',
        activos: ['presupuestoComputadora'],
    },
    {
        usuario: 'rrhh',
        area: 'OGRH',
        nombre: 'Carlos Quispe Medina',
        activos: ['rrhhComputadora', 'rrhhEscaner'],
    },
    {
        usuario: 'lucia',
        area: 'SG_FAT',
        nombre: 'Lucía Palomino Vargas',
        activos: ['fiscalizacionComputadora', 'fiscalizacionProyector'],
    },
    {
        usuario: 'maria',
        area: 'SG_INF',
        nombre: 'María Flores Cconocc',
        activos: ['infraestructuraLaptop', 'infraestructuraImpresora'],
    },
] as const;

const TECNICOS = ['yeico', 'luis'] as const;

const ACTIVOS_MANTENIMIENTO = [
    'fiscalizacionComputadora',
    'fiscalizacionProyector',
    'infraestructuraLaptop',
    'infraestructuraImpresora',
    'presupuestoComputadora',
    'rentasComputadora',
    'rentasImpresora',
] as const;

interface TrasladoSeed {
    activo: keyof typeof ACTIVO;
    areaOrigen: keyof typeof AREA;
    areaDestino: keyof typeof AREA;
    usuarioDestino: keyof typeof USUARIO | null;
    fecha: Date;
}

function fechaLima(diasDesdeInicio: number, hora: number, minuto = 0): Date {
    return new Date(Date.UTC(2026, 2, 16 + diasDesdeInicio, hora + 5, minuto));
}

/**
 * Solo se conservan los traslados institucionalmente confirmados:
 * SJB-RH-001: OGRH -> OGA.
 * SJB-RH-002: OGRH -> GM.
 *
 * Los activos OTIC no se trasladan.
 */
const TRASLADOS: TrasladoSeed[] = [
    {
        activo: 'rrhhComputadora',
        areaOrigen: 'OGRH',
        areaDestino: 'OGA',
        usuarioDestino: null,
        fecha: fechaLima(12, 10),
    },
    {
        activo: 'rrhhEscaner',
        areaOrigen: 'OGRH',
        areaDestino: 'GM',
        usuarioDestino: null,
        fecha: fechaLima(22, 11),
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

// Impacto y urgencia de cada prioridad, según la matriz del sistema
const CLASIFICACION_DEMO = {
  CRITICA: { impacto: 'ALTO', urgencia: 'ALTA' },
  ALTA: { impacto: 'MEDIO', urgencia: 'ALTA' },
  MEDIA: { impacto: 'MEDIO', urgencia: 'MEDIA' },
  BAJA: { impacto: 'BAJO', urgencia: 'MEDIA' },
} as const;

const PRIORIDADES = [
    ...Array<string>(15).fill('BAJA'),
    ...Array<string>(30).fill('MEDIA'),
    ...Array<string>(21).fill('ALTA'),
    ...Array<string>(9).fill('CRITICA'),
];

function clasificacionDe(prioridad: unknown) {
  const clave = prioridad as keyof typeof CLASIFICACION_DEMO;
  const { impacto, urgencia } = CLASIFICACION_DEMO[clave];
  if (MATRIZ_PRIORIDAD[impacto][urgencia] !== clave) {
    throw new Error(`La clasificación de demostración no coincide con la matriz: ${clave}`);
  }
  return { impacto, urgencia };
}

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

type RangoAtencion = readonly [minimo: number, maximo: number];

const RANGOS_ATENCION: readonly RangoAtencion[] = [
    [10, 20],
    [5, 15],
    [20, 60],
    [10, 25],
    [10, 25],
    [20, 45],
    [20, 60],
    [30, 120],
];

function obtenerDuracionAtencionMinutos(
    categoriaIndice: number,
    numeroTicket: number,
): number {
    const [minimo, maximo] = obtenerElemento(
        RANGOS_ATENCION,
        categoriaIndice,
        `No existe un rango de atención para la categoría ${categoriaIndice}.`,
    );

    return minimo + ((numeroTicket * 7 + categoriaIndice * 3) % (maximo - minimo + 1));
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
    exigir(valor !== null && valor !== undefined, mensaje);
    return valor;
}

function obtenerElemento<T>(
    valores: readonly T[],
    indice: number,
    mensaje: string,
): T {
    return exigirValor(valores[indice], mensaje);
}

/**
 * Resuelve los UUID reales generados por el seed institucional.
 * Las búsquedas utilizan claves naturales, nunca UUID históricos.
 */
async function resolverCatalogos(
    tx: Prisma.TransactionClient,
): Promise<CatalogosDemo> {
    const codigosAreas = Object.values(AREA);
    const emailsUsuarios = Object.values(USUARIO);
    const codigosActivos = Object.values(ACTIVO);

    const [
        areasEncontradas,
        usuariosEncontrados,
        categoriasEncontradas,
        activosEncontrados,
    ] = await Promise.all([
        tx.area.findMany({
            where: { codigo: { in: [...codigosAreas] } },
            select: { id: true, codigo: true },
        }),
        tx.usuario.findMany({
            where: { email: { in: [...emailsUsuarios] } },
            select: { id: true, email: true },
        }),
        tx.categoriaProblema.findMany({
            where: { nombre: { in: [...CATEGORIA_PROBLEMA] } },
            select: { id: true, nombre: true },
        }),
        tx.activo.findMany({
            where: { codigo_patrimonial: { in: [...codigosActivos] } },
            select: { id: true, codigo_patrimonial: true },
        }),
    ]);

    const areasPorCodigo = new Map(
        areasEncontradas.map((item) => [item.codigo, item.id]),
    );

    const usuariosPorEmail = new Map(
        usuariosEncontrados.map((item) => [item.email, item.id]),
    );

    const categoriasPorNombre = new Map(
        categoriasEncontradas.map((item) => [item.nombre, item.id]),
    );

    const activosPorCodigo = new Map(
        activosEncontrados.map((item) => [item.codigo_patrimonial, item.id]),
    );

    const areas = {
        GM: exigirValor(areasPorCodigo.get(AREA.GM), `No existe el área ${AREA.GM}.`),
        OGRH: exigirValor(areasPorCodigo.get(AREA.OGRH), `No existe el área ${AREA.OGRH}.`),
        OTIC: exigirValor(areasPorCodigo.get(AREA.OTIC), `No existe el área ${AREA.OTIC}.`),
        OP: exigirValor(areasPorCodigo.get(AREA.OP), `No existe el área ${AREA.OP}.`),
        SG_REN: exigirValor(areasPorCodigo.get(AREA.SG_REN), `No existe el área ${AREA.SG_REN}.`),
        SG_FAT: exigirValor(areasPorCodigo.get(AREA.SG_FAT), `No existe el área ${AREA.SG_FAT}.`),
        SG_INF: exigirValor(areasPorCodigo.get(AREA.SG_INF), `No existe el área ${AREA.SG_INF}.`),
        OGA: exigirValor(areasPorCodigo.get(AREA.OGA), `No existe el área ${AREA.OGA}.`),
    };

    const usuarios = {
        ana: exigirValor(usuariosPorEmail.get(USUARIO.ana), `No existe el usuario ${USUARIO.ana}.`),
        presupuesto: exigirValor(usuariosPorEmail.get(USUARIO.presupuesto), `No existe el usuario ${USUARIO.presupuesto}.`),
        rrhh: exigirValor(usuariosPorEmail.get(USUARIO.rrhh), `No existe el usuario ${USUARIO.rrhh}.`),
        lucia: exigirValor(usuariosPorEmail.get(USUARIO.lucia), `No existe el usuario ${USUARIO.lucia}.`),
        maria: exigirValor(usuariosPorEmail.get(USUARIO.maria), `No existe el usuario ${USUARIO.maria}.`),
        luis: exigirValor(usuariosPorEmail.get(USUARIO.luis), `No existe el usuario ${USUARIO.luis}.`),
        yeico: exigirValor(usuariosPorEmail.get(USUARIO.yeico), `No existe el usuario ${USUARIO.yeico}.`),
        admin: exigirValor(usuariosPorEmail.get(USUARIO.admin), `No existe el usuario ${USUARIO.admin}.`),
    };

    const categoriasProblema = CATEGORIA_PROBLEMA.map((nombre) =>
        exigirValor(
            categoriasPorNombre.get(nombre),
            `No existe la categoría de problema "${nombre}".`,
        ),
    );

    const activos = {
        soporteYeico: exigirValor(activosPorCodigo.get(ACTIVO.soporteYeico), `No existe el activo ${ACTIVO.soporteYeico}.`),
        soporteLuis: exigirValor(activosPorCodigo.get(ACTIVO.soporteLuis), `No existe el activo ${ACTIVO.soporteLuis}.`),
        laptopAdmin: exigirValor(activosPorCodigo.get(ACTIVO.laptopAdmin), `No existe el activo ${ACTIVO.laptopAdmin}.`),
        servidor: exigirValor(activosPorCodigo.get(ACTIVO.servidor), `No existe el activo ${ACTIVO.servidor}.`),
        switch: exigirValor(activosPorCodigo.get(ACTIVO.switch), `No existe el activo ${ACTIVO.switch}.`),
        rentasComputadora: exigirValor(activosPorCodigo.get(ACTIVO.rentasComputadora), `No existe el activo ${ACTIVO.rentasComputadora}.`),
        rentasImpresora: exigirValor(activosPorCodigo.get(ACTIVO.rentasImpresora), `No existe el activo ${ACTIVO.rentasImpresora}.`),
        rrhhComputadora: exigirValor(activosPorCodigo.get(ACTIVO.rrhhComputadora), `No existe el activo ${ACTIVO.rrhhComputadora}.`),
        rrhhEscaner: exigirValor(activosPorCodigo.get(ACTIVO.rrhhEscaner), `No existe el activo ${ACTIVO.rrhhEscaner}.`),
        infraestructuraLaptop: exigirValor(activosPorCodigo.get(ACTIVO.infraestructuraLaptop), `No existe el activo ${ACTIVO.infraestructuraLaptop}.`),
        infraestructuraImpresora: exigirValor(activosPorCodigo.get(ACTIVO.infraestructuraImpresora), `No existe el activo ${ACTIVO.infraestructuraImpresora}.`),
        presupuestoComputadora: exigirValor(activosPorCodigo.get(ACTIVO.presupuestoComputadora), `No existe el activo ${ACTIVO.presupuestoComputadora}.`),
        fiscalizacionComputadora: exigirValor(activosPorCodigo.get(ACTIVO.fiscalizacionComputadora), `No existe el activo ${ACTIVO.fiscalizacionComputadora}.`),
        fiscalizacionProyector: exigirValor(activosPorCodigo.get(ACTIVO.fiscalizacionProyector), `No existe el activo ${ACTIVO.fiscalizacionProyector}.`),
    };

    return {
        areas,
        usuarios,
        categoriasProblema,
        activos,
    };
}

async function validarCatalogos(
    tx: Prisma.TransactionClient,
    catalogos: CatalogosDemo,
): Promise<void> {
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

    exigir(
        catalogos.categoriasProblema.length === CATEGORIA_PROBLEMA.length,
        'No se resolvieron todas las categorías de problemas.',
    );

    const idsUsuarios = Object.values(catalogos.usuarios);

    const usuariosEncontrados = await tx.usuario.findMany({
        where: { id: { in: idsUsuarios } },
        select: { id: true, rol: true, activo: true },
    });

    exigir(usuariosEncontrados.length === 8, 'No se encontraron todos los usuarios esperados.');
    exigir(usuariosEncontrados.every((usuario) => usuario.activo), 'Hay usuarios institucionales inactivos.');

    const admin = usuariosEncontrados.find(
        (usuario) => usuario.id === catalogos.usuarios.admin,
    );

    exigir(admin?.rol === 'ADMINISTRADOR', 'El usuario administrador no tiene el rol esperado.');

    const idsTecnicos = [catalogos.usuarios.yeico, catalogos.usuarios.luis];

    const tecnicos = usuariosEncontrados.filter(
        (usuario) => idsTecnicos.includes(usuario.id),
    );

    exigir(
        tecnicos.length === 2 && tecnicos.every((usuario) => usuario.rol === 'TECNICO'),
        'Los técnicos institucionales no coinciden con lo esperado.',
    );
}

function construirTickets(catalogos: CatalogosDemo): {
    tickets: Prisma.TicketCreateManyInput[];
    seguimientos: Prisma.SeguimientoTicketCreateManyInput[];
    evaluaciones: Prisma.EvaluacionCreateManyInput[];
    notificaciones: Prisma.NotificacionCreateManyInput[];
    idsTickets: string[];
} {
    const estados = barajarDeterminista(ESTADOS, 29);
    const prioridades = barajarDeterminista(PRIORIDADES, 17);

    const solicitantes = SOLICITANTES.map((solicitante) => ({
        id: catalogos.usuarios[solicitante.usuario],
        area: catalogos.areas[solicitante.area],
        nombre: solicitante.nombre,
        activos: solicitante.activos.map((codigo) => catalogos.activos[codigo]),
    }));

    const tecnicos = TECNICOS.map((tecnico) => catalogos.usuarios[tecnico]);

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
            solicitantes,
            (indice * 3) % solicitantes.length,
            `No existe un solicitante para el ticket ${numero}.`,
        );

        const categoriaIndice = (indice * 5) % CATEGORIA_PROBLEMA.length;

        const tecnico = obtenerElemento(
            tecnicos,
            indice % tecnicos.length,
            `No existe un técnico para el ticket ${numero}.`,
        );

        const diaCreacion = Math.floor((indice * 70) / (TOTAL_TICKETS - 1));
        const fechaCreacion = fechaEvento(diaCreacion, 8 + (indice % 4));

        const activosDisponibles = solicitante.activos.filter((activoId) => {
            const traslado = TRASLADOS.find(
                (item) => catalogos.activos[item.activo] === activoId,
            );

            return !traslado || fechaCreacion < traslado.fecha;
        });

        const activoId = indice % 3 === 0 || activosDisponibles.length === 0
            ? null
            : obtenerElemento(
                activosDisponibles,
                indice % activosDisponibles.length,
                `No existe un activo disponible para el ticket ${numero}.`,
            );

        const esFinalizado = estado === 'RESUELTO' || estado === 'CERRADO';

        const fechaAsignacion = ['ASIGNADO', 'EN_PROGRESO', 'EN_ESPERA', 'RESUELTO', 'CERRADO'].includes(estado)
            ? fechaEvento(diaCreacion, 17)
            : null;

        const fechaInicio = ['EN_PROGRESO', 'EN_ESPERA', 'RESUELTO', 'CERRADO'].includes(estado)
            ? fechaEvento(diaCreacion + 1, 10)
            : null;

        // Ticket 27: reparación de hardware con espera por disponibilidad de componente.
        const esCasoHardwareExcepcional = numero === 27 && esFinalizado;

        const duracionAtencionMin = esFinalizado
            ? esCasoHardwareExcepcional
                ? 360
                : obtenerDuracionAtencionMinutos(categoriaIndice, numero)
            : null;

        const minutosEsperaHardware = esCasoHardwareExcepcional ? 270 : 0;

        const fechaResolucion = esFinalizado && fechaInicio && duracionAtencionMin !== null
            ? new Date(fechaInicio.getTime() + duracionAtencionMin * 60_000)
            : null;

        const fechaCierre = estado === 'CERRADO' && fechaResolucion
            ? new Date(fechaResolucion.getTime() + 4 * 60 * 60_000)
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

        tickets.push({
            id: ticketId,
            numero_ticket: `TIC-${ANIO}-${String(numero).padStart(4, '0')}`,
            titulo,
            descripcion,
            prioridad: prioridad as Prisma.TicketCreateManyInput['prioridad'],
            tipo: 'INCIDENTE',
            ...clasificacionDe(prioridad),
            estado: estado as NonNullable<Prisma.TicketCreateManyInput['estado']>,
            fecha_creacion: fechaCreacion,
            fecha_actualizacion: fechaActualizacion,
            fecha_asignacion: fechaAsignacion,
            fecha_inicio_atencion: fechaInicio,
            fecha_resolucion: fechaResolucion,
            tiempo_atencion_min: duracionAtencionMin !== null
                ? Math.max(1, duracionAtencionMin - minutosEsperaHardware)
                : null,
            solucion_aplicada: esFinalizado
                ? obtenerElemento(SOLUCIONES, categoriaIndice, 'Falta la solución de la categoría.')
                : null,
            solicitante_id: solicitante.id,
            tecnico_id: ['PENDIENTE', 'CANCELADO'].includes(estado) ? null : tecnico,
            activo_id: activoId,
            categoria_id: obtenerElemento(
                catalogos.categoriasProblema,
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
                catalogos.usuarios.admin,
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

        if (esCasoHardwareExcepcional && fechaInicio) {
            const fechaInicioEspera = new Date(fechaInicio.getTime() + 30 * 60_000);
            const fechaFinEspera = new Date(fechaInicioEspera.getTime() + 270 * 60_000);

            agregarSeguimiento(
                'espera-hardware',
                'CAMBIO_ESTADO',
                tecnico,
                fechaInicioEspera,
                'Diagnóstico realizado. La reparación queda temporalmente en espera por la disponibilidad del componente de reemplazo.',
                'EN_PROGRESO',
                'EN_ESPERA',
            );

            notificar(
                'espera-hardware',
                'CAMBIO_ESTADO',
                solicitante.id,
                fechaInicioEspera,
                'Reparación temporalmente en espera',
                `El ticket TIC-${ANIO}-${String(numero).padStart(4, '0')} requiere un componente de reemplazo.`,
            );

            agregarSeguimiento(
                'reanudar-hardware',
                'CAMBIO_ESTADO',
                tecnico,
                fechaFinEspera,
                'Se recibió el componente necesario y se reanudó la reparación del equipo.',
                'EN_ESPERA',
                'EN_PROGRESO',
            );

            notificar(
                'reanudar-hardware',
                'CAMBIO_ESTADO',
                solicitante.id,
                fechaFinEspera,
                'Reparación reanudada',
                `Se recibió el componente y se reanudó la atención del ticket TIC-${ANIO}-${String(numero).padStart(4, '0')}.`,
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
                catalogos.usuarios.admin,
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

function construirMantenimientos(catalogos: CatalogosDemo): {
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

    const activosMantenimiento = ACTIVOS_MANTENIMIENTO.map(
        (codigo) => catalogos.activos[codigo],
    );

    const tecnicos = TECNICOS.map(
        (tecnico) => catalogos.usuarios[tecnico],
    );

    for (let indiceActivo = 0; indiceActivo < activosMantenimiento.length; indiceActivo += 1) {
        const activoId = obtenerElemento(
            activosMantenimiento,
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
                tecnicos,
                indice % tecnicos.length,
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
                programado_por_id: catalogos.usuarios.admin,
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
                    destinatario_id: catalogos.usuarios.admin,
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

function construirTraslados(
    catalogos: CatalogosDemo,
): Prisma.TrasladoCreateManyInput[] {
    return TRASLADOS.map((traslado, indice) => ({
        id: uuidDeterminista(`traslado:${indice + 1}`),
        fecha_traslado: traslado.fecha,
        motivo: 'Reasignación de equipo para atender necesidades operativas y optimizar los recursos tecnológicos municipales.',
        activo_id: catalogos.activos[traslado.activo],
        origen_area_id: catalogos.areas[traslado.areaOrigen],
        destino_area_id: catalogos.areas[traslado.areaDestino],
        usuario_autoriza_id: catalogos.usuarios.admin,
    }));
}

async function validarConflictos(
    tx: Prisma.TransactionClient,
    catalogos: CatalogosDemo,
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

    const idsActivosTrasladados = TRASLADOS.map(
        (item) => catalogos.activos[item.activo],
    );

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
        const activoId = catalogos.activos[traslado.activo];
        const areaOrigenId = catalogos.areas[traslado.areaOrigen];

        const activo = activos.find((item) => item.id === activoId);

        exigir(
            activo !== undefined,
            `No se encontró el activo ${ACTIVO[traslado.activo]}.`,
        );

        exigir(
            activo.area_id === areaOrigenId,
            `El activo ${ACTIVO[traslado.activo]} no está en su área de origen. Se aborta para proteger el inventario.`,
        );
    }

    const usuariosDestinoIds = [
        ...new Set(
            TRASLADOS
                .map((item) => item.usuarioDestino)
                .filter((usuario): usuario is keyof typeof USUARIO => usuario !== null)
                .map((usuario) => catalogos.usuarios[usuario]),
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
        if (traslado.usuarioDestino === null) {
            continue;
        }

        const usuarioId = catalogos.usuarios[traslado.usuarioDestino];
        const areaDestinoId = catalogos.areas[traslado.areaDestino];

        const usuario = usuariosDestino.find(
            (item) => item.id === usuarioId,
        );

        exigir(
            usuario !== undefined,
            `No existe el usuario receptor del traslado del activo ${ACTIVO[traslado.activo]}.`,
        );

        exigir(
            usuario.activo && usuario.area_id === areaDestinoId,
            `El usuario receptor del activo ${ACTIVO[traslado.activo]} no está activo o no pertenece al área de destino.`,
        );
    }

    const idsActivosMantenimiento = ACTIVOS_MANTENIMIENTO.map(
        (codigo) => catalogos.activos[codigo],
    );

    const activosMantenimiento = await tx.activo.findMany({
        where: { id: { in: idsActivosMantenimiento } },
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
            activo_id: { in: idsActivosMantenimiento },
            estado: { in: ['PROGRAMADO', 'EN_EJECUCION'] },
        },
        select: { id: true, activo_id: true },
    });

    exigir(
        mantenimientosAjeno.length === 0,
        'Hay mantenimientos activos ajenos al seed en los activos seleccionados. No se modificó nada.',
    );

    // Protección explícita: ningún activo OTIC será trasladado por este seed.
    const idsActivosOTIC = [
        catalogos.activos.soporteYeico,
        catalogos.activos.soporteLuis,
        catalogos.activos.laptopAdmin,
        catalogos.activos.servidor,
        catalogos.activos.switch,
    ];

    const activosOTIC = await tx.activo.findMany({
        where: { id: { in: idsActivosOTIC } },
        select: { id: true, area_id: true },
    });

    exigir(
        activosOTIC.length === idsActivosOTIC.length,
        'No se encontraron todos los activos asignados a OTIC.',
    );

    exigir(
        activosOTIC.every((activo) => activo.area_id === catalogos.areas.OTIC),
        'Se detectó un activo OTIC fuera de su área. Se aborta para proteger el inventario.',
    );
}

async function main(): Promise<void> {
    const datosTicketsBase = construirTickets;
    const datosMantenimientosBase = construirMantenimientos;
    let totalNotificaciones = 0;
    await prisma.$transaction(async (tx) => {
        const catalogos = await resolverCatalogos(tx);

        await validarCatalogos(tx, catalogos);

        const datosTickets = datosTicketsBase(catalogos);
        const datosMantenimientos = datosMantenimientosBase(catalogos);
        const datosTraslados = construirTraslados(catalogos);

        exigir(datosTickets.tickets.length === TOTAL_TICKETS, 'La generación de tickets no produjo 75 registros.');
        exigir(datosTickets.evaluaciones.length === 42, 'La generación no produjo 42 evaluaciones.');
        exigir(datosMantenimientos.mantenimientos.length === TOTAL_MANTENIMIENTOS, 'La generación no produjo 14 mantenimientos.');
        exigir(datosTraslados.length === TOTAL_TRASLADOS, 'La generación no produjo 2 traslados.');

        const notificaciones = [
            ...datosTickets.notificaciones,
            ...datosMantenimientos.notificaciones,
        ];

                totalNotificaciones = notificaciones.length;

        await validarConflictos(
            tx,
            catalogos,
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
                    id: catalogos.activos[traslado.activo],
                    area_id: catalogos.areas[traslado.areaOrigen],
                },
                data: {
                    area_id: catalogos.areas[traslado.areaDestino],
                    usuario_asignado_id: traslado.usuarioDestino === null
                        ? null
                        : catalogos.usuarios[traslado.usuarioDestino],
                },
            });

            exigir(
                resultado.count === 1,
                `No se pudo actualizar correctamente el activo ${ACTIVO[traslado.activo]} durante el traslado.`,
            );
        }

        const activosEnMantenimiento = [
            catalogos.activos.fiscalizacionComputadora,
            catalogos.activos.fiscalizacionProyector,
        ];

        await tx.activo.updateMany({
            where: {
                id: { in: activosEnMantenimiento },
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

        exigir(tickets === TOTAL_TICKETS, `Verificación final: se esperaban ${TOTAL_TICKETS} tickets y se encontraron ${tickets}.`);
        exigir(seguimientos === datosTickets.seguimientos.length, 'La cantidad de seguimientos no coincide con la generada.');
        exigir(evaluaciones === 42, `Verificación final: se esperaban 42 evaluaciones y se encontraron ${evaluaciones}.`);
        exigir(mantenimientos === TOTAL_MANTENIMIENTOS, `Verificación final: se esperaban ${TOTAL_MANTENIMIENTOS} mantenimientos y se encontraron ${mantenimientos}.`);
        exigir(traslados === TOTAL_TRASLADOS, `Verificación final: se esperaban ${TOTAL_TRASLADOS} traslados y se encontraron ${traslados}.`);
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
                id: {
                    in: TRASLADOS.map((item) => catalogos.activos[item.activo]),
                },
            },
            select: {
                id: true,
                area_id: true,
                usuario_asignado_id: true,
            },
        });

        for (const traslado of TRASLADOS) {
            const activoId = catalogos.activos[traslado.activo];

            const activo = activosTrasladados.find(
                (item) => item.id === activoId,
            );

            exigir(
                activo?.area_id === catalogos.areas[traslado.areaDestino] &&
                activo.usuario_asignado_id === (
                    traslado.usuarioDestino === null
                        ? null
                        : catalogos.usuarios[traslado.usuarioDestino]
                ),
                `La verificación final del traslado del activo ${ACTIVO[traslado.activo]} no coincide con lo esperado.`,
            );
        }

        const cantidadActivosEnMantenimiento = await tx.activo.count({
            where: {
                id: { in: activosEnMantenimiento },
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

        // Comprobación final adicional de los cinco activos OTIC.
        const activosOTICFinales = await tx.activo.findMany({
            where: {
                id: {
                    in: [
                        catalogos.activos.soporteYeico,
                        catalogos.activos.soporteLuis,
                        catalogos.activos.laptopAdmin,
                        catalogos.activos.servidor,
                        catalogos.activos.switch,
                    ],
                },
            },
            select: { id: true, area_id: true },
        });

        exigir(
            activosOTICFinales.length === 5 &&
            activosOTICFinales.every((activo) => activo.area_id === catalogos.areas.OTIC),
            'La verificación final detectó cambios inesperados en los activos de OTIC.',
        );

        process.stdout.write([
            '',
            '========== VERIFICACIÓN INTERNA DEL SEED DEMO ==========',
            `Tickets: ${tickets}`,
            `Seguimientos: ${seguimientos}`,
            `Evaluaciones: ${evaluaciones}`,
            `Mantenimientos: ${mantenimientos}`,
            `Traslados: ${traslados}`,
            `Notificaciones: ${notifs}`,
            'Activos OTIC conservados: 5',
            'Contador anual TIC-2026: al menos 75',
            '',
        ].join('\n'));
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
        'Traslados: 2 (SJB-RH-001 y SJB-RH-002)',
        'Activos OTIC conservados: 5',
        `Notificaciones: ${totalNotificaciones}`,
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
