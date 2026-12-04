import 'dotenv/config';
import bcrypt from 'bcrypt';
import { randomBytes } from 'node:crypto';
import {
    chmod,
    mkdir,
    readFile,
    rename,
    unlink,
    writeFile,
} from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

import prisma from '#shared/config/prisma.js';

const SALT_ROUNDS = 12;
const PASSWORD_BYTES = 24;

const CANTIDADES_ESPERADAS = {
    areas: 34,
    usuarios: 8,
    categoriasActivo: 7,
    categoriasProblema: 8,
    activos: 14,
} as const;

interface AreaSeed {
    codigo: string;
    nombre: string;
    padre: string | null;
    descripcion: string;
}

interface CategoriaActivoSeed {
    nombre: string;
    descripcion: string;
}

interface CategoriaProblemaSeed {
    nombre: string;
    descripcion: string;
    prioridad_sugerida: 'BAJA' | 'MEDIA' | 'ALTA' | 'CRITICA';
}

interface UsuarioSeed {
    nombre: string;
    email: string;
    rol: 'ADMINISTRADOR' | 'TECNICO' | 'SOLICITANTE';
    area: string;
}

interface ActivoSeed {
    codigo: string;
    nombre: string;
    marca: string;
    modelo: string;
    serie: string;
    categoria: string;
    area: string;
    usuario: string | null;
    fecha: string;
    valor: number;
}

interface Credencial {
    nombre: string;
    email: string;
    password: string;
}

interface RegistroCredencialNoValidado {
    nombre: unknown;
    email: unknown;
    password: unknown;
}

// ============================================================
// 1. ORGANIGRAMA INSTITUCIONAL
// ============================================================

const AREAS: AreaSeed[] = [
    {
        codigo: 'CONCEJO',
        nombre: 'Concejo Municipal',
        padre: null,
        descripcion: 'Órgano de gobierno municipal.',
    },
    {
        codigo: 'OCI',
        nombre: 'Órgano de Control Institucional',
        padre: 'CONCEJO',
        descripcion: 'Órgano de control institucional.',
    },
    {
        codigo: 'PP',
        nombre: 'Procuraduría Pública',
        padre: 'CONCEJO',
        descripcion: 'Órgano de defensa jurídica municipal.',
    },
    {
        codigo: 'CCLD',
        nombre: 'Concejo de Coordinación Local Distrital',
        padre: 'CONCEJO',
        descripcion: 'Instancia de coordinación local distrital.',
    },
    {
        codigo: 'JDVC',
        nombre: 'Junta de Delegados Vecinales y Comunales',
        padre: 'CONCEJO',
        descripcion: 'Instancia de representación vecinal y comunal.',
    },
    {
        codigo: 'ALCALDIA',
        nombre: 'Alcaldía',
        padre: 'CONCEJO',
        descripcion: 'Órgano ejecutivo de gobierno municipal.',
    },
    {
        codigo: 'GM',
        nombre: 'Gerencia Municipal',
        padre: 'ALCALDIA',
        descripcion: 'Órgano responsable de la dirección administrativa municipal.',
    },
    {
        codigo: 'OGACGD',
        nombre: 'Oficina General de Atención al Ciudadano y Gestión Documentaria',
        padre: 'GM',
        descripcion: 'Atención al ciudadano y gestión documentaria.',
    },
    {
        codigo: 'OGA',
        nombre: 'Oficina General de Administración',
        padre: 'GM',
        descripcion: 'Órgano general de administración.',
    },
    {
        codigo: 'OAF',
        nombre: 'Oficina de Administración Financiera',
        padre: 'OGA',
        descripcion: 'Administración financiera municipal.',
    },
    {
        codigo: 'OAB',
        nombre: 'Oficina de Abastecimiento',
        padre: 'OGA',
        descripcion: 'Abastecimiento y gestión de recursos materiales.',
    },
    {
        codigo: 'OGRH',
        nombre: 'Oficina de Gestión de Recursos Humanos',
        padre: 'OGA',
        descripcion: 'Gestión de recursos humanos.',
    },
    {
        codigo: 'OTIC',
        nombre: 'Oficina TIC',
        padre: 'OGA',
        descripcion: 'Tecnologías de información y comunicación.',
    },
    {
        codigo: 'OGAJ',
        nombre: 'Oficina General de Asesoría Jurídica',
        padre: 'GM',
        descripcion: 'Asesoramiento jurídico institucional.',
    },
    {
        codigo: 'OGPP',
        nombre: 'Oficina General de Planeamiento y Presupuesto',
        padre: 'GM',
        descripcion: 'Planeamiento y presupuesto institucional.',
    },
    {
        codigo: 'OPMI',
        nombre: 'Oficina de Planeamiento, Modernización e Inversiones',
        padre: 'OGPP',
        descripcion: 'Planeamiento, modernización e inversiones.',
    },
    {
        codigo: 'OP',
        nombre: 'Oficina de Presupuesto',
        padre: 'OGPP',
        descripcion: 'Gestión presupuestaria.',
    },
    {
        codigo: 'GRAT',
        nombre: 'Gerencia de Recaudación y Administración Tributaria',
        padre: 'GM',
        descripcion: 'Gestión de recaudación y administración tributaria.',
    },
    {
        codigo: 'SG-REN',
        nombre: 'Subgerencia de Rentas',
        padre: 'GRAT',
        descripcion: 'Administración de rentas municipales.',
    },
    {
        codigo: 'SG-FAT',
        nombre: 'Subgerencia de Fiscalización Administrativa y Tributaria',
        padre: 'GRAT',
        descripcion: 'Fiscalización administrativa y tributaria.',
    },
    {
        codigo: 'SG-EC',
        nombre: 'Subgerencia de Ejecución Coactiva',
        padre: 'GRAT',
        descripcion: 'Ejecución coactiva municipal.',
    },
    {
        codigo: 'GDTI',
        nombre: 'Gerencia de Desarrollo Territorial e Infraestructura',
        padre: 'GM',
        descripcion: 'Gestión territorial e infraestructura.',
    },
    {
        codigo: 'SG-DTL',
        nombre: 'Subgerencia de Desarrollo Territorial y Licencias',
        padre: 'GDTI',
        descripcion: 'Desarrollo territorial y licencias.',
    },
    {
        codigo: 'SG-FEP',
        nombre: 'Subgerencia de Formulación de Estudios y Proyectos',
        padre: 'GDTI',
        descripcion: 'Formulación de estudios y proyectos.',
    },
    {
        codigo: 'SG-INF',
        nombre: 'Subgerencia de Infraestructura',
        padre: 'GDTI',
        descripcion: 'Gestión de infraestructura.',
    },
    {
        codigo: 'SG-SLP',
        nombre: 'Subgerencia de Supervisión y Liquidación de Proyectos',
        padre: 'GDTI',
        descripcion: 'Supervisión y liquidación de proyectos.',
    },
    {
        codigo: 'GSMGA',
        nombre: 'Gerencia de Servicios Municipales y Gestión Ambiental',
        padre: 'GM',
        descripcion: 'Servicios municipales y gestión ambiental.',
    },
    {
        codigo: 'SG-PSC',
        nombre: 'Subgerencia de Participación y Seguridad Ciudadana',
        padre: 'GSMGA',
        descripcion: 'Participación y seguridad ciudadana.',
    },
    {
        codigo: 'SG-SMGA',
        nombre: 'Subgerencia de Servicios Municipales y Gestión Ambiental',
        padre: 'GSMGA',
        descripcion: 'Servicios municipales y gestión ambiental.',
    },
    {
        codigo: 'SG-TSV',
        nombre: 'Subgerencia de Transportes y Seguridad Vial',
        padre: 'GSMGA',
        descripcion: 'Transportes y seguridad vial.',
    },
    {
        codigo: 'GDES',
        nombre: 'Gerencia de Desarrollo Económico y Social',
        padre: 'GM',
        descripcion: 'Desarrollo económico y social.',
    },
    {
        codigo: 'SG-DEP',
        nombre: 'Subgerencia de Desarrollo Económico y Productivo',
        padre: 'GDES',
        descripcion: 'Desarrollo económico y productivo.',
    },
    {
        codigo: 'SG-CLCS',
        nombre: 'Subgerencia de Comercio, Licencias y Control Sanitario',
        padre: 'GDES',
        descripcion: 'Comercio, licencias y control sanitario.',
    },
    {
        codigo: 'SG-SPS',
        nombre: 'Subgerencia de Servicios y Programas Sociales',
        padre: 'GDES',
        descripcion: 'Servicios y programas sociales.',
    },
];

// ============================================================
// 2. CATÁLOGO DE ACTIVOS
// ============================================================

const CATEGORIAS_ACTIVO: CategoriaActivoSeed[] = [
    {
        nombre: 'Computadoras de escritorio',
        descripcion: 'Equipos informáticos de escritorio.',
    },
    {
        nombre: 'Laptops',
        descripcion: 'Computadoras portátiles institucionales.',
    },
    {
        nombre: 'Impresoras',
        descripcion: 'Impresoras y equipos multifuncionales.',
    },
    {
        nombre: 'Escáneres',
        descripcion: 'Equipos de digitalización documental.',
    },
    {
        nombre: 'Servidores',
        descripcion: 'Servidores físicos institucionales.',
    },
    {
        nombre: 'Equipos de red',
        descripcion: 'Switches, routers y equipos de conectividad.',
    },
    {
        nombre: 'Equipos audiovisuales',
        descripcion: 'Proyectores y equipos audiovisuales.',
    },
];

// ============================================================
// 3. CATÁLOGO DE PROBLEMAS
// ============================================================

const CATEGORIAS_PROBLEMA: CategoriaProblemaSeed[] = [
    {
        nombre: 'Hardware',
        descripcion: 'Fallos físicos de computadoras y componentes.',
        prioridad_sugerida: 'ALTA',
    },
    {
        nombre: 'Software y sistema operativo',
        descripcion: 'Errores de programas y sistemas operativos.',
        prioridad_sugerida: 'MEDIA',
    },
    {
        nombre: 'Red y conectividad',
        descripcion: 'Problemas de conexión y acceso a la red institucional.',
        prioridad_sugerida: 'ALTA',
    },
    {
        nombre: 'Impresoras y escáneres',
        descripcion: 'Incidencias de impresión y digitalización.',
        prioridad_sugerida: 'MEDIA',
    },
    {
        nombre: 'Sistemas y aplicaciones institucionales',
        descripcion: 'Incidencias en aplicaciones y sistemas municipales.',
        prioridad_sugerida: 'ALTA',
    },
    {
        nombre: 'Correo electrónico',
        descripcion: 'Problemas de acceso y funcionamiento del correo.',
        prioridad_sugerida: 'MEDIA',
    },
    {
        nombre: 'Cuentas y permisos de usuario',
        descripcion: 'Altas, bloqueos, accesos y permisos.',
        prioridad_sugerida: 'MEDIA',
    },
    {
        nombre: 'Periféricos y accesorios',
        descripcion: 'Teclados, mouse, monitores y otros periféricos.',
        prioridad_sugerida: 'BAJA',
    },
];

// ============================================================
// 4. USUARIOS INSTITUCIONALES
// ============================================================

const USUARIOS: UsuarioSeed[] = [
    {
        nombre: 'Edgar E. Sullca Contreras',
        email: 'admin.ti@sjb.gob.pe',
        rol: 'ADMINISTRADOR',
        area: 'OTIC',
    },
    {
        nombre: 'Yeico Branny Barrientos Vila',
        email: 'yeico.soporte@sjb.gob.pe',
        rol: 'TECNICO',
        area: 'OTIC',
    },
    {
        nombre: 'Luis M. Cárdenas Palomino',
        email: 'luis.soporte@sjb.gob.pe',
        rol: 'TECNICO',
        area: 'OTIC',
    },
    {
        nombre: 'Ana De Armas Huamán',
        email: 'ana.rentas@sjb.gob.pe',
        rol: 'SOLICITANTE',
        area: 'SG-REN',
    },
    {
        nombre: 'Carlos Quispe Medina',
        email: 'carlos.rrhh@sjb.gob.pe',
        rol: 'SOLICITANTE',
        area: 'OGRH',
    },
    {
        nombre: 'María Flores Cconocc',
        email: 'maria.infraestructura@sjb.gob.pe',
        rol: 'SOLICITANTE',
        area: 'SG-INF',
    },
    {
        nombre: 'Carlos Ayala Ccenta',
        email: 'carlos.presupuesto@sjb.gob.pe',
        rol: 'SOLICITANTE',
        area: 'OP',
    },
    {
        nombre: 'Lucía Palomino Vargas',
        email: 'lucia.fiscalizacion@sjb.gob.pe',
        rol: 'SOLICITANTE',
        area: 'SG-FAT',
    },
];

// ============================================================
// 5. INVENTARIO TECNOLÓGICO FICTICIO
// ============================================================

const ACTIVOS: ActivoSeed[] = [
    {
        codigo: 'SJB-TI-001',
        nombre: 'Computadora de soporte 01',
        marca: 'Dell',
        modelo: 'OptiPlex 7090',
        serie: 'DELL-SJB-001',
        categoria: 'Computadoras de escritorio',
        area: 'OTIC',
        usuario: 'yeico.soporte@sjb.gob.pe',
        fecha: '2024-01-15',
        valor: 3200,
    },
    {
        codigo: 'SJB-TI-002',
        nombre: 'Computadora de soporte 02',
        marca: 'HP',
        modelo: 'ProDesk 400 G7',
        serie: 'HP-SJB-002',
        categoria: 'Computadoras de escritorio',
        area: 'OTIC',
        usuario: 'luis.soporte@sjb.gob.pe',
        fecha: '2023-08-10',
        valor: 2900,
    },
    {
        codigo: 'SJB-TI-003',
        nombre: 'Laptop administración TIC',
        marca: 'Lenovo',
        modelo: 'ThinkPad E14',
        serie: 'LEN-SJB-003',
        categoria: 'Laptops',
        area: 'OTIC',
        usuario: 'admin.ti@sjb.gob.pe',
        fecha: '2024-03-12',
        valor: 3500,
    },
    {
        codigo: 'SJB-TI-004',
        nombre: 'Servidor institucional',
        marca: 'Dell',
        modelo: 'PowerEdge T350',
        serie: 'DELL-SRV-004',
        categoria: 'Servidores',
        area: 'OTIC',
        usuario: null,
        fecha: '2023-02-20',
        valor: 12500,
    },
    {
        codigo: 'SJB-TI-005',
        nombre: 'Switch principal',
        marca: 'Cisco',
        modelo: 'CBS350-24T',
        serie: 'CISCO-SW-005',
        categoria: 'Equipos de red',
        area: 'OTIC',
        usuario: null,
        fecha: '2023-06-15',
        valor: 2800,
    },
    {
        codigo: 'SJB-REN-001',
        nombre: 'Computadora de rentas 01',
        marca: 'HP',
        modelo: 'ProDesk 400 G6',
        serie: 'HP-REN-001',
        categoria: 'Computadoras de escritorio',
        area: 'SG-REN',
        usuario: 'ana.rentas@sjb.gob.pe',
        fecha: '2022-11-10',
        valor: 2600,
    },
    {
        codigo: 'SJB-REN-002',
        nombre: 'Impresora de rentas',
        marca: 'Epson',
        modelo: 'L5290',
        serie: 'EPS-REN-002',
        categoria: 'Impresoras',
        area: 'SG-REN',
        usuario: 'ana.rentas@sjb.gob.pe',
        fecha: '2023-04-18',
        valor: 1250,
    },
    {
        codigo: 'SJB-RH-001',
        nombre: 'Computadora de recursos humanos',
        marca: 'Lenovo',
        modelo: 'ThinkCentre M70',
        serie: 'LEN-RH-001',
        categoria: 'Computadoras de escritorio',
        area: 'OGRH',
        usuario: 'carlos.rrhh@sjb.gob.pe',
        fecha: '2023-05-20',
        valor: 2750,
    },
    {
        codigo: 'SJB-RH-002',
        nombre: 'Escáner de legajos',
        marca: 'Canon',
        modelo: 'DR-C225 II',
        serie: 'CAN-RH-002',
        categoria: 'Escáneres',
        area: 'OGRH',
        usuario: 'carlos.rrhh@sjb.gob.pe',
        fecha: '2023-07-11',
        valor: 1800,
    },
    {
        codigo: 'SJB-INF-001',
        nombre: 'Laptop de infraestructura',
        marca: 'HP',
        modelo: 'ProBook 450 G8',
        serie: 'HP-INF-001',
        categoria: 'Laptops',
        area: 'SG-INF',
        usuario: 'maria.infraestructura@sjb.gob.pe',
        fecha: '2023-09-05',
        valor: 3300,
    },
    {
        codigo: 'SJB-INF-002',
        nombre: 'Impresora de infraestructura',
        marca: 'Brother',
        modelo: 'MFC-L8900CDW',
        serie: 'BRO-INF-002',
        categoria: 'Impresoras',
        area: 'SG-INF',
        usuario: 'maria.infraestructura@sjb.gob.pe',
        fecha: '2022-10-14',
        valor: 2400,
    },
    {
        codigo: 'SJB-PRE-001',
        nombre: 'Computadora de presupuesto',
        marca: 'Dell',
        modelo: 'OptiPlex 5080',
        serie: 'DELL-PRE-001',
        categoria: 'Computadoras de escritorio',
        area: 'OP',
        usuario: 'carlos.presupuesto@sjb.gob.pe',
        fecha: '2022-12-02',
        valor: 2700,
    },
    {
        codigo: 'SJB-FIS-001',
        nombre: 'Computadora de fiscalización',
        marca: 'HP',
        modelo: 'ProDesk 400 G7',
        serie: 'HP-FIS-001',
        categoria: 'Computadoras de escritorio',
        area: 'SG-FAT',
        usuario: 'lucia.fiscalizacion@sjb.gob.pe',
        fecha: '2023-01-19',
        valor: 2850,
    },
    {
        codigo: 'SJB-FIS-002',
        nombre: 'Proyector de fiscalización',
        marca: 'Epson',
        modelo: 'PowerLite X49',
        serie: 'EPS-FIS-002',
        categoria: 'Equipos audiovisuales',
        area: 'SG-FAT',
        usuario: null,
        fecha: '2023-08-22',
        valor: 2100,
    },
];

// ============================================================
// 6. GESTIÓN SEGURA DE CREDENCIALES
// ============================================================

const DIRECTORIO_DATOS = join(
    process.env.LOCALAPPDATA ?? join(homedir(), 'AppData', 'Local'),
    'SIGESTIC-SJB',
);

const RUTA_CREDENCIALES = join(
    DIRECTORIO_DATOS,
    'credenciales-iniciales.json',
);

function generarPassword(): string {
    return randomBytes(PASSWORD_BYTES).toString('base64url');
}

function esArregloDesconocido(valor: unknown): valor is unknown[] {
    return Array.isArray(valor);
}

function esRegistroCredencial(
    valor: unknown,
): valor is RegistroCredencialNoValidado {
    return (
        typeof valor === 'object' &&
        valor !== null &&
        !Array.isArray(valor) &&
        'nombre' in valor &&
        'email' in valor &&
        'password' in valor
    );
}

async function cargarCredencialesExistentes(): Promise<Credencial[]> {
    let contenido: string;

    try {
        contenido = await readFile(RUTA_CREDENCIALES, 'utf8');
    } catch (error: unknown) {
        if (
            typeof error === 'object' &&
            error !== null &&
            'code' in error &&
            error.code === 'ENOENT'
        ) {
            return [];
        }

        throw new Error(
            `No se pudo leer el archivo de credenciales: ${RUTA_CREDENCIALES}`,
            { cause: error },
        );
    }

    let datos: unknown;

    try {
        datos = JSON.parse(contenido);
    } catch (error: unknown) {
        throw new Error(
            'El archivo de credenciales contiene JSON inválido. No se continuará para evitar perder contraseñas existentes.',
            { cause: error },
        );
    }

    if (!esArregloDesconocido(datos)) {
        throw new Error(
            'El archivo de credenciales debe contener un arreglo.',
        );
    }

    const credenciales: Credencial[] = [];
    const correos = new Set<string>();

    for (const dato of datos) {
        if (!esRegistroCredencial(dato)) {
            throw new Error(
                'Se encontró una credencial con una estructura inválida. No se continuará.',
            );
        }

        const nombre = dato.nombre;
        const email = dato.email;
        const password = dato.password;

        if (
            typeof nombre !== 'string' ||
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            nombre.trim().length === 0 ||
            email.trim().length === 0 ||
            password.length === 0
        ) {
            throw new Error(
                'Se encontró una credencial con una estructura inválida. No se continuará.',
            );
        }

        if (correos.has(email)) {
            throw new Error(
                `El archivo de credenciales contiene el correo duplicado: ${email}`,
            );
        }

        correos.add(email);

        credenciales.push({
            nombre,
            email,
            password,
        });
    }

    return credenciales;
}

async function guardarCredenciales(
    credenciales: Credencial[],
): Promise<void> {
    await mkdir(DIRECTORIO_DATOS, { recursive: true });

    const archivoTemporal = join(
        DIRECTORIO_DATOS,
        `credenciales-iniciales.${process.pid}.${randomBytes(8).toString('hex')}.tmp`,
    );

    try {
        await writeFile(
            archivoTemporal,
            JSON.stringify(credenciales, null, 2),
            {
                encoding: 'utf8',
                flag: 'wx',
                mode: 0o600,
            },
        );

        try {
            await chmod(archivoTemporal, 0o600);
        } catch {
            // En Windows los permisos se administran mediante ACL.
        }

        await rename(archivoTemporal, RUTA_CREDENCIALES);
    } catch (error: unknown) {
        try {
            await unlink(archivoTemporal);
        } catch {
            // El archivo temporal puede no existir.
        }

        throw new Error(
            'No se pudieron guardar de forma segura las credenciales iniciales.',
            { cause: error },
        );
    }
}

// ============================================================
// 7. VALIDACIONES PREVIAS
// ============================================================

function esFechaCalendarioValida(fecha: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
        return false;
    }

    const [anioTexto, mesTexto, diaTexto] = fecha.split('-');

    if (!anioTexto || !mesTexto || !diaTexto) {
        return false;
    }

    const anio = Number(anioTexto);
    const mes = Number(mesTexto);
    const dia = Number(diaTexto);

    const fechaUtc = new Date(Date.UTC(anio, mes - 1, dia));

    return (
        fechaUtc.getUTCFullYear() === anio &&
        fechaUtc.getUTCMonth() === mes - 1 &&
        fechaUtc.getUTCDate() === dia
    );
}

function validarDatosInstitucionales(): void {
    console.log('Validando datos institucionales...');

    if (AREAS.length !== CANTIDADES_ESPERADAS.areas) {
        throw new Error(
            `Se esperaban ${CANTIDADES_ESPERADAS.areas} áreas y se encontraron ${AREAS.length}.`,
        );
    }

    if (USUARIOS.length !== CANTIDADES_ESPERADAS.usuarios) {
        throw new Error(
            `Se esperaban ${CANTIDADES_ESPERADAS.usuarios} usuarios y se encontraron ${USUARIOS.length}.`,
        );
    }

    if (
        CATEGORIAS_ACTIVO.length !==
        CANTIDADES_ESPERADAS.categoriasActivo
    ) {
        throw new Error('La cantidad de categorías de activos no coincide.');
    }

    if (
        CATEGORIAS_PROBLEMA.length !==
        CANTIDADES_ESPERADAS.categoriasProblema
    ) {
        throw new Error('La cantidad de categorías de problemas no coincide.');
    }

    if (ACTIVOS.length !== CANTIDADES_ESPERADAS.activos) {
        throw new Error(
            `Se esperaban ${CANTIDADES_ESPERADAS.activos} activos y se encontraron ${ACTIVOS.length}.`,
        );
    }

    const codigosArea = new Set(AREAS.map((area) => area.codigo));

    if (codigosArea.size !== AREAS.length) {
        throw new Error('Hay códigos de áreas duplicados.');
    }

    for (const area of AREAS) {
        if (area.padre && !codigosArea.has(area.padre)) {
            throw new Error(
                `El área ${area.codigo} referencia un padre inexistente: ${area.padre}.`,
            );
        }

        if (area.padre === area.codigo) {
            throw new Error(
                `El área ${area.codigo} no puede ser su propio padre.`,
            );
        }
    }

    const correos = new Set(USUARIOS.map((usuario) => usuario.email));

    if (correos.size !== USUARIOS.length) {
        throw new Error('Hay correos electrónicos duplicados en los usuarios.');
    }

    for (const usuario of USUARIOS) {
        if (!codigosArea.has(usuario.area)) {
            throw new Error(
                `El usuario ${usuario.email} referencia un área inexistente: ${usuario.area}.`,
            );
        }
    }

    const nombresCategoriaActivo = new Set(
        CATEGORIAS_ACTIVO.map((categoria) => categoria.nombre),
    );

    if (nombresCategoriaActivo.size !== CATEGORIAS_ACTIVO.length) {
        throw new Error('Hay categorías de activos duplicadas.');
    }

    const nombresCategoriaProblema = new Set(
        CATEGORIAS_PROBLEMA.map((categoria) => categoria.nombre),
    );

    if (nombresCategoriaProblema.size !== CATEGORIAS_PROBLEMA.length) {
        throw new Error('Hay categorías de problemas duplicadas.');
    }

    const codigosActivo = new Set(
        ACTIVOS.map((activo) => activo.codigo),
    );

    if (codigosActivo.size !== ACTIVOS.length) {
        throw new Error('Hay códigos patrimoniales duplicados.');
    }

    const seriesActivo = new Set(
        ACTIVOS.map((activo) => activo.serie),
    );

    if (seriesActivo.size !== ACTIVOS.length) {
        throw new Error('Hay números de serie duplicados.');
    }

    for (const activo of ACTIVOS) {
        if (!nombresCategoriaActivo.has(activo.categoria)) {
            throw new Error(
                `El activo ${activo.codigo} tiene una categoría inexistente: ${activo.categoria}.`,
            );
        }

        if (!codigosArea.has(activo.area)) {
            throw new Error(
                `El activo ${activo.codigo} tiene un área inexistente: ${activo.area}.`,
            );
        }

        if (
            activo.usuario !== null &&
            !correos.has(activo.usuario)
        ) {
            throw new Error(
                `El activo ${activo.codigo} tiene un usuario inexistente: ${activo.usuario}.`,
            );
        }

        if (!Number.isFinite(activo.valor) || activo.valor < 0) {
            throw new Error(
                `El activo ${activo.codigo} tiene un valor de compra inválido.`,
            );
        }

        if (!esFechaCalendarioValida(activo.fecha)) {
            throw new Error(
                `El activo ${activo.codigo} tiene una fecha inválida.`,
            );
        }
    }

    console.log('Validaciones institucionales superadas.');
}

// ============================================================
// 8. PREPARACIÓN DE CREDENCIALES
// ============================================================

async function prepararCredenciales(): Promise<Map<string, Credencial>> {
    console.log('\nPreparando credenciales iniciales...');

    const credencialesExistentes = await cargarCredencialesExistentes();

    const credencialesPorCorreo = new Map(
        credencialesExistentes.map((credencial) => [
            credencial.email,
            credencial,
        ]),
    );

    const usuariosRegistrados = await prisma.usuario.findMany({
        where: {
            email: {
                in: USUARIOS.map((usuario) => usuario.email),
            },
        },
        select: {
            email: true,
        },
    });

    const correosRegistrados = new Set(
        usuariosRegistrados.map((usuario) => usuario.email),
    );

    const nuevasCredenciales: Credencial[] = USUARIOS
        .filter(
            (usuario) =>
                !correosRegistrados.has(usuario.email) &&
                !credencialesPorCorreo.has(usuario.email),
        )
        .map((usuario) => ({
            nombre: usuario.nombre,
            email: usuario.email,
            password: generarPassword(),
        }));

    if (nuevasCredenciales.length > 0) {
        const todasLasCredenciales = [
            ...credencialesExistentes,
            ...nuevasCredenciales,
        ];

        await guardarCredenciales(todasLasCredenciales);

        for (const credencial of nuevasCredenciales) {
            credencialesPorCorreo.set(
                credencial.email,
                credencial,
            );
        }

        console.log(
            `Credenciales nuevas preparadas: ${nuevasCredenciales.length}`,
        );

        console.log(`Archivo local: ${RUTA_CREDENCIALES}`);
        console.log('No compartas este archivo ni lo subas a Git.');
    } else {
        console.log('No se necesitan credenciales nuevas.');
    }

    return credencialesPorCorreo;
}

// ============================================================
// 9. EJECUCIÓN DEL SEED INSTITUCIONAL
// ============================================================

async function ejecutarSeed(): Promise<void> {
    console.log('\n==============================================');
    console.log(' SEED INSTITUCIONAL SIGESTIC-SJB');
    console.log('==============================================\n');

    validarDatosInstitucionales();

    // Las contraseñas se guardan antes de iniciar la transacción.
    const credencialesPorCorreo = await prepararCredenciales();

    await prisma.$transaction(
        async (tx) => {
            // ------------------------------------------------
            // 9.1. ÁREAS
            // ------------------------------------------------

            console.log('\nProcesando organigrama institucional...');

            const areaIds = new Map<string, string>();
            const pendientes = [...AREAS];

            while (pendientes.length > 0) {
                let procesadas = 0;

                for (let i = pendientes.length - 1; i >= 0; i--) {
                    const area = pendientes[i];

                    if (!area) {
                        continue;
                    }

                    if (
                        area.padre !== null &&
                        !areaIds.has(area.padre)
                    ) {
                        continue;
                    }

                    let padreId: string | null = null;

                    if (area.padre !== null) {
                        const idPadre = areaIds.get(area.padre);

                        if (!idPadre) {
                            throw new Error(
                                `No se encontró el identificador del área padre ${area.padre} de ${area.codigo}.`,
                            );
                        }

                        padreId = idPadre;
                    }

                    const registro = await tx.area.upsert({
                        where: {
                            codigo: area.codigo,
                        },
                        create: {
                            codigo: area.codigo,
                            nombre: area.nombre,
                            descripcion: area.descripcion,
                            area_padre_id: padreId,
                            activo: true,
                        },
                        update: {
                            nombre: area.nombre,
                            descripcion: area.descripcion,
                            area_padre_id: padreId,
                            activo: true,
                        },
                        select: {
                            id: true,
                        },
                    });

                    areaIds.set(area.codigo, registro.id);

                    pendientes.splice(i, 1);
                    procesadas++;
                }

                if (procesadas === 0) {
                    throw new Error(
                        'No se pudo resolver la jerarquía de áreas. Verifica las relaciones padre-hijo.',
                    );
                }
            }

            console.log(`Áreas procesadas: ${areaIds.size}`);

            // ------------------------------------------------
            // 9.2. CATEGORÍAS DE ACTIVOS
            // ------------------------------------------------

            console.log('\nProcesando categorías de activos...');

            const categoriaActivoIds = new Map<string, string>();

            for (const categoria of CATEGORIAS_ACTIVO) {
                const registro = await tx.categoriaActivo.upsert({
                    where: {
                        nombre: categoria.nombre,
                    },
                    create: {
                        ...categoria,
                        activo: true,
                    },
                    update: {
                        ...categoria,
                        activo: true,
                    },
                    select: {
                        id: true,
                    },
                });

                categoriaActivoIds.set(
                    categoria.nombre,
                    registro.id,
                );
            }

            console.log(
                `Categorías de activos procesadas: ${categoriaActivoIds.size}`,
            );

            // ------------------------------------------------
            // 9.3. CATEGORÍAS DE PROBLEMAS
            // ------------------------------------------------

            console.log('\nProcesando categorías de problemas...');

            const categoriaProblemaIds = new Map<string, string>();

            for (const categoria of CATEGORIAS_PROBLEMA) {
                const registro = await tx.categoriaProblema.upsert({
                    where: {
                        nombre: categoria.nombre,
                    },
                    create: {
                        nombre: categoria.nombre,
                        descripcion: categoria.descripcion,
                        prioridad_sugerida: categoria.prioridad_sugerida,
                        activo: true,
                    },
                    update: {
                        descripcion: categoria.descripcion,
                        prioridad_sugerida: categoria.prioridad_sugerida,
                        activo: true,
                    },
                    select: {
                        id: true,
                    },
                });

                categoriaProblemaIds.set(
                    categoria.nombre,
                    registro.id,
                );
            }

            console.log(
                `Categorías de problemas procesadas: ${categoriaProblemaIds.size}`,
            );

            // ------------------------------------------------
            // 9.4. USUARIOS
            // ------------------------------------------------

            console.log('\nProcesando usuarios institucionales...');

            const usuarioIds = new Map<string, string>();

            for (const usuario of USUARIOS) {
                const areaId = areaIds.get(usuario.area);

                if (!areaId) {
                    throw new Error(
                        `No existe el área ${usuario.area} para ${usuario.email}.`,
                    );
                }

                const existente = await tx.usuario.findUnique({
                    where: {
                        email: usuario.email,
                    },
                    select: {
                        id: true,
                    },
                });

                let usuarioId: string;

                if (existente) {
                    const actualizado = await tx.usuario.update({
                        where: {
                            email: usuario.email,
                        },
                        data: {
                            nombre: usuario.nombre,
                            rol: usuario.rol,
                            area_id: areaId,
                            activo: true,
                        },
                        select: {
                            id: true,
                        },
                    });

                    usuarioId = actualizado.id;
                } else {
                    const credencial = credencialesPorCorreo.get(
                        usuario.email,
                    );

                    if (!credencial) {
                        throw new Error(
                            `No existe una contraseña preparada para el usuario ${usuario.email}.`,
                        );
                    }

                    const passwordHash = await bcrypt.hash(
                        credencial.password,
                        SALT_ROUNDS,
                    );

                    const creado = await tx.usuario.create({
                        data: {
                            nombre: usuario.nombre,
                            email: usuario.email,
                            password: passwordHash,
                            rol: usuario.rol,
                            area_id: areaId,
                            activo: true,
                        },
                        select: {
                            id: true,
                        },
                    });

                    usuarioId = creado.id;
                }

                usuarioIds.set(usuario.email, usuarioId);
            }

            console.log(`Usuarios procesados: ${usuarioIds.size}`);

            // ------------------------------------------------
            // 9.5. ACTIVOS
            // ------------------------------------------------

            console.log('\nProcesando inventario tecnológico...');

            for (const activo of ACTIVOS) {
                const categoriaId = categoriaActivoIds.get(
                    activo.categoria,
                );

                const areaId = areaIds.get(activo.area);

                const usuarioId = activo.usuario
                    ? (usuarioIds.get(activo.usuario) ?? null)
                    : null;

                if (!categoriaId || !areaId) {
                    throw new Error(
                        `Falta una categoría o área para el activo ${activo.codigo}.`,
                    );
                }

                if (
                    activo.usuario !== null &&
                    !usuarioId
                ) {
                    throw new Error(
                        `No existe el usuario asignado al activo ${activo.codigo}.`,
                    );
                }

                await tx.activo.upsert({
                    where: {
                        codigo_patrimonial: activo.codigo,
                    },
                    create: {
                        codigo_patrimonial: activo.codigo,
                        nombre: activo.nombre,
                        marca: activo.marca,
                        modelo: activo.modelo,
                        numero_serie: activo.serie,
                        estado: 'OPERATIVO',
                        fecha_adquisicion: new Date(
                            `${activo.fecha}T12:00:00-05:00`,
                        ),
                        valor_compra: activo.valor,
                        observaciones:
                            'Registro ficticio de inventario para entorno de demostración.',
                        categoria_id: categoriaId,
                        area_id: areaId,
                        usuario_asignado_id: usuarioId,
                    },
                    update: {
                        nombre: activo.nombre,
                        marca: activo.marca,
                        modelo: activo.modelo,
                        valor_compra: activo.valor,
                        categoria_id: categoriaId,
                    },
                });
            }

            console.log(`Activos procesados: ${ACTIVOS.length}`);

            // ------------------------------------------------
            // 9.6. RESUMEN TRANSACCIONAL
            // ------------------------------------------------

            console.log('\nResumen de operaciones:');
            console.log(`- Áreas: ${areaIds.size}`);
            console.log(`- Categorías de activos: ${categoriaActivoIds.size}`);
            console.log(`- Categorías de problemas: ${categoriaProblemaIds.size}`);
            console.log(`- Usuarios: ${usuarioIds.size}`);
            console.log(`- Activos: ${ACTIVOS.length}`);
        },
        {
            maxWait: 10000,
            timeout: 60000,
        },
    );

    console.log('\n==============================================');
    console.log(' SEED INSTITUCIONAL COMPLETADO');
    console.log('==============================================');
    console.log(`Archivo de credenciales: ${RUTA_CREDENCIALES}`);
    console.log('Las contraseñas no se muestran en la terminal.');
    console.log('Conserva el archivo de credenciales en un lugar seguro.');
}

ejecutarSeed()
    .catch((error: unknown) => {
        console.error(
            '\nError ejecutando el seed institucional:',
            error,
        );

        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
