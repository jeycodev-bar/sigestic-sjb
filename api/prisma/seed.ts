// =============================================================================
// api/prisma/seed.ts
// SiGeTIC — Sistema Integrado de Gestión de Soporte Técnico e Inventario TIC
// Municipalidad Distrital de San Juan Bautista
// -----------------------------------------------------------------------------
// Seed enterprise-grade: organigrama completo, inventario realista, tickets
// con historial de seguimiento y notificaciones para demo/QA.
// =============================================================================

import bcrypt from 'bcrypt';
import prisma from '../src/config/prisma.js';
import {
    RolUsuario,
    Prioridad,
    EstadoActivo,
    EstadoTicket,
    TipoAccion,
    TipoMantenimiento,
    EstadoMantenimiento,
    TipoNotificacion,
    EstadoNotificacion,
} from '../src/generated/prisma/index.js';

async function main() {
    console.log('🚀 Iniciando Seeding Enterprise — SiGeTIC v2...\n');

    // ===========================================================================
    // 1. ÁREAS — Organigrama completo de la Municipalidad Distrital de San Juan
    //    Bautista. Se crean primero las raíces y luego las hijas con area_padre_id.
    // ===========================================================================
    console.log('📐 Creando estructura organizacional...');

    // ── Raíces ──────────────────────────────────────────────────────────────────
    const concejo = await prisma.area.create({
        data: { nombre: 'Concejo Municipal', codigo: 'CM-01', ubicacion: 'Sala de Sesiones, Piso 2' },
    });

    const oci = await prisma.area.create({
        data: { nombre: 'Órgano de Control Institucional', codigo: 'OCI-01', ubicacion: 'Piso 2' },
    });

    const procuraduria = await prisma.area.create({
        data: { nombre: 'Procuraduría Pública', codigo: 'PP-01', ubicacion: 'Piso 2' },
    });

    const ccld = await prisma.area.create({
        data: {
            nombre: 'Concejo de Coordinación Local Distrital',
            codigo: 'CCLD-01',
            ubicacion: 'Sala de Reuniones, Piso 1',
        },
    });

    const jdvc = await prisma.area.create({
        data: {
            nombre: 'Junta de Delegados Vecinales y Comunales',
            codigo: 'JDVC-01',
            ubicacion: 'Piso 1',
        },
    });

    const alcaldia = await prisma.area.create({
        data: { nombre: 'Alcaldía', codigo: 'ALC-01', ubicacion: 'Piso 2' },
    });

    const gerenciaMunicipal = await prisma.area.create({
        data: { nombre: 'Gerencia Municipal', codigo: 'GM-01', ubicacion: 'Piso 2' },
    });

    const gerenciaRecaudacion = await prisma.area.create({
        data: {
            nombre: 'Gerencia de Recaudación y Administración Tributaria',
            codigo: 'GRAT-01',
            ubicacion: 'Piso 1',
        },
    });

    const gerenciaDesarrolloTerritorial = await prisma.area.create({
        data: {
            nombre: 'Gerencia de Desarrollo Territorial e Infraestructura',
            codigo: 'GDTI-01',
            ubicacion: 'Piso 2',
        },
    });

    const gerenciaServicios = await prisma.area.create({
        data: {
            nombre: 'Gerencia de Servicios Municipales y Gestión Ambiental',
            codigo: 'GSMGA-01',
            ubicacion: 'Piso 2 - Ala Sur',
        },
    });

    const gerenciaDesarrolloEconomico = await prisma.area.create({
        data: {
            nombre: 'Gerencia de Desarrollo Económico y Social',
            codigo: 'GDES-01',
            ubicacion: 'Piso 1 - Ala Norte',
        },
    });

    // ── Hijas de Gerencia Municipal ─────────────────────────────────────────────
    const ofAtencioCiudadano = await prisma.area.create({
        data: {
            nombre: 'Oficina General de Atención al Ciudadano y Gestión Documentaria',
            codigo: 'OGACGD-01',
            area_padre_id: gerenciaMunicipal.id,
            ubicacion: 'Piso 1 - Mesa de Partes',
        },
    });

    const ofAdministracion = await prisma.area.create({
        data: {
            nombre: 'Oficina General de Administración',
            codigo: 'OGA-01',
            area_padre_id: gerenciaMunicipal.id,
            ubicacion: 'Piso 2',
        },
    });

    // Sub-hijas de Oficina General de Administración
    const ofAdmFinanciera = await prisma.area.create({
        data: {
            nombre: 'Oficina de Administración Financiera',
            codigo: 'OAF-01',
            area_padre_id: ofAdministracion.id,
            ubicacion: 'Piso 2 - Oficina 201',
        },
    });

    const ofRecursosHumanos = await prisma.area.create({
        data: {
            nombre: 'Oficina de Gestión de Recursos Humanos',
            codigo: 'OGRH-01',
            area_padre_id: ofAdministracion.id,
            ubicacion: 'Piso 2 - Oficina 202',
        },
    });

    const ofAbastecimiento = await prisma.area.create({
        data: {
            nombre: 'Oficina de Abastecimiento',
            codigo: 'OAB-01',
            area_padre_id: ofAdministracion.id,
            ubicacion: 'Piso 2 - Oficina 203',
        },
    });

    const oficinaTIC = await prisma.area.create({
        data: {
            nombre: 'Oficina TIC',
            codigo: 'OTIC-01',
            area_padre_id: ofAdministracion.id,
            ubicacion: 'Piso 3 - Data Center',
        },
    });

    const ofAsesLegal = await prisma.area.create({
        data: {
            nombre: 'Oficina General de Asesoría Jurídica',
            codigo: 'OGAJ-01',
            area_padre_id: gerenciaMunicipal.id,
            ubicacion: 'Piso 2 - Oficina 210',
        },
    });

    const ofPlaneamiento = await prisma.area.create({
        data: {
            nombre: 'Oficina General de Planeamiento y Presupuesto',
            codigo: 'OGPP-01',
            area_padre_id: gerenciaMunicipal.id,
            ubicacion: 'Piso 3 - Oficina 301',
        },
    });

    // Sub-hijas de Planeamiento y Presupuesto
    const ofModernizacion = await prisma.area.create({
        data: {
            nombre: 'Oficina de Planeamiento, Modernización e Inversiones',
            codigo: 'OPMI-01',
            area_padre_id: ofPlaneamiento.id,
            ubicacion: 'Piso 3 - Oficina 302',
        },
    });

    const ofPresupuesto = await prisma.area.create({
        data: {
            nombre: 'Oficina de Presupuesto',
            codigo: 'OPRE-01',
            area_padre_id: ofPlaneamiento.id,
            ubicacion: 'Piso 3 - Oficina 303',
        },
    });

    // ── Hijas de Gerencia de Recaudación y Administración Tributaria ────────────
    const sgRentas = await prisma.area.create({
        data: {
            nombre: 'Subgerencia de Rentas',
            codigo: 'SGR-01',
            area_padre_id: gerenciaRecaudacion.id,
            ubicacion: 'Piso 1 - Oficina 101',
        },
    });

    const sgFiscalizacion = await prisma.area.create({
        data: {
            nombre: 'Subgerencia de Fiscalización Administrativa y Tributaria',
            codigo: 'SGFAT-01',
            area_padre_id: gerenciaRecaudacion.id,
            ubicacion: 'Piso 1 - Oficina 102',
        },
    });

    const sgCoactiva = await prisma.area.create({
        data: {
            nombre: 'Subgerencia de Ejecución Coactiva',
            codigo: 'SGEC-01',
            area_padre_id: gerenciaRecaudacion.id,
            ubicacion: 'Piso 1 - Oficina 103',
        },
    });

    // ── Hijas de Gerencia de Desarrollo Territorial e Infraestructura ───────────
    const sgDesarrolloTerritorial = await prisma.area.create({
        data: {
            nombre: 'Subgerencia de Desarrollo Territorial y Licencias',
            codigo: 'SGDTL-01',
            area_padre_id: gerenciaDesarrolloTerritorial.id,
            ubicacion: 'Piso 2 - Oficina 201',
        },
    });

    const sgFormulacionEstudios = await prisma.area.create({
        data: {
            nombre: 'Subgerencia de Formulación de Estudios y Proyectos',
            codigo: 'SGFEP-01',
            area_padre_id: gerenciaDesarrolloTerritorial.id,
            ubicacion: 'Piso 2 - Oficina 202',
        },
    });

    const sgInfraestructura = await prisma.area.create({
        data: {
            nombre: 'Subgerencia de Infraestructura',
            codigo: 'SGINF-01',
            area_padre_id: gerenciaDesarrolloTerritorial.id,
            ubicacion: 'Piso 2 - Oficina 203',
        },
    });

    const sgSupervision = await prisma.area.create({
        data: {
            nombre: 'Subgerencia de Supervisión y Liquidación de Proyectos',
            codigo: 'SGSLP-01',
            area_padre_id: gerenciaDesarrolloTerritorial.id,
            ubicacion: 'Piso 2 - Oficina 204',
        },
    });

    // ── Hijas de Gerencia de Servicios Municipales y Gestión Ambiental ──────────
    const sgSeguridad = await prisma.area.create({
        data: {
            nombre: 'Subgerencia de Participación y Seguridad Ciudadana',
            codigo: 'SGPSC-01',
            area_padre_id: gerenciaServicios.id,
            ubicacion: 'Piso 1 - Módulo Sur',
        },
    });

    const sgServiciosMunicipales = await prisma.area.create({
        data: {
            nombre: 'Subgerencia de Servicios Municipales y Gestión Ambiental',
            codigo: 'SGSGA-01',
            area_padre_id: gerenciaServicios.id,
            ubicacion: 'Piso 1 - Módulo Norte',
        },
    });

    const sgTransportes = await prisma.area.create({
        data: {
            nombre: 'Subgerencia de Transportes y Seguridad Vial',
            codigo: 'SGTSV-01',
            area_padre_id: gerenciaServicios.id,
            ubicacion: 'Piso 1 - Módulo Central',
        },
    });

    // ── Hijas de Gerencia de Desarrollo Económico y Social ──────────────────────
    const sgDesarrolloEconomico = await prisma.area.create({
        data: {
            nombre: 'Subgerencia de Desarrollo Económico y Productivo',
            codigo: 'SGDEP-01',
            area_padre_id: gerenciaDesarrolloEconomico.id,
            ubicacion: 'Piso 2 - Oficina 211',
        },
    });

    const sgComercio = await prisma.area.create({
        data: {
            nombre: 'Subgerencia de Comercio, Licencias y Control Sanitario',
            codigo: 'SGCLCS-01',
            area_padre_id: gerenciaDesarrolloEconomico.id,
            ubicacion: 'Piso 2 - Oficina 212',
        },
    });

    const sgProgramasSociales = await prisma.area.create({
        data: {
            nombre: 'Subgerencia de Servicios y Programas Sociales',
            codigo: 'SGSPS-01',
            area_padre_id: gerenciaDesarrolloEconomico.id,
            ubicacion: 'Piso 2 - Oficina 213',
        },
    });

    console.log('  ✅ Organigrama municipal completo creado.\n');

    // ===========================================================================
    // 2. USUARIOS
    //    - 1 ADMINISTRADOR (jefe TIC)
    //    - 2 TÉCNICOS
    //    - 5 SOLICITANTES distribuidos en distintas áreas
    // ===========================================================================
    console.log('👥 Creando usuarios...');

    const hash = await bcrypt.hash('Admin@2026', 10);
    const hashTec = await bcrypt.hash('Tecnico@2026', 10);
    const hashSol = await bcrypt.hash('Solicitante@2026', 10);

    const admin = await prisma.usuario.create({
        data: {
            nombre: 'Edgar E. Sullca Contreras',
            email: 'admin.ti@sjb.gob.pe',
            password: hash,
            rol: RolUsuario.ADMINISTRADOR,
            area_id: oficinaTIC.id,
        },
    });

    // Asignar admin como responsable de la Oficina TIC
    await prisma.area.update({
        where: { id: oficinaTIC.id },
        data: { responsable_id: admin.id },
    });

    const tecnico1 = await prisma.usuario.create({
        data: {
            nombre: 'Yeico B. Barrientos Vila',
            email: 'yeico.soporte@sjb.gob.pe',
            password: hashTec,
            rol: RolUsuario.TECNICO,
            area_id: oficinaTIC.id,
        },
    });

    const tecnico2 = await prisma.usuario.create({
        data: {
            nombre: 'Luis M. Cárdenas Palomino',
            email: 'luis.soporte@sjb.gob.pe',
            password: hashTec,
            rol: RolUsuario.TECNICO,
            area_id: oficinaTIC.id,
        },
    });

    const solRentas = await prisma.usuario.create({
        data: {
            nombre: 'Ana De Armas Huamán',
            email: 'ana.rentas@sjb.gob.pe',
            password: hashSol,
            rol: RolUsuario.SOLICITANTE,
            area_id: sgRentas.id,
        },
    });

    const solRRHH = await prisma.usuario.create({
        data: {
            nombre: 'Carlos Quispe Medina',
            email: 'carlos.rrhh@sjb.gob.pe',
            password: hashSol,
            rol: RolUsuario.SOLICITANTE,
            area_id: ofRecursosHumanos.id,
        },
    });

    const solInfra = await prisma.usuario.create({
        data: {
            nombre: 'María Flores Cconocc',
            email: 'maria.infraestructura@sjb.gob.pe',
            password: hashSol,
            rol: RolUsuario.SOLICITANTE,
            area_id: sgInfraestructura.id,
        },
    });

    const solPresupuesto = await prisma.usuario.create({
        data: {
            nombre: 'Carlos Ayala Ccenta',
            email: 'carlos.presupuesto@sjb.gob.pe',
            password: hashSol,
            rol: RolUsuario.SOLICITANTE,
            area_id: ofPresupuesto.id,
        },
    });

    const solFiscal = await prisma.usuario.create({
        data: {
            nombre: 'Lucía Palomino Vargas',
            email: 'lucia.fiscalizacion@sjb.gob.pe',
            password: hashSol,
            rol: RolUsuario.SOLICITANTE,
            area_id: sgFiscalizacion.id,
        },
    });

    console.log('  ✅ Usuarios creados (1 admin, 2 técnicos, 5 solicitantes).\n');

    // ===========================================================================
    // 3. CATEGORÍAS DE ACTIVO
    //    Clasificación del parque tecnológico municipal.
    // ===========================================================================
    console.log('🗂️  Creando categorías de activo...');

    const catPC = await prisma.categoriaActivo.create({
        data: {
            nombre: 'Computadora de Escritorio',
            descripcion: 'PCs de escritorio de uso administrativo',
        },
    });

    const catLaptop = await prisma.categoriaActivo.create({
        data: {
            nombre: 'Laptop',
            descripcion: 'Laptops para trabajo móvil y presentaciones',
        },
    });

    const catImpresora = await prisma.categoriaActivo.create({
        data: {
            nombre: 'Impresora / Multifuncional',
            descripcion: 'Impresoras láser y multifuncionales de red',
        },
    });

    const catSwitch = await prisma.categoriaActivo.create({
        data: {
            nombre: 'Equipamiento de Red',
            descripcion: 'Switches, routers, access points y UPS de red',
        },
    });

    const catServidor = await prisma.categoriaActivo.create({
        data: {
            nombre: 'Servidor',
            descripcion: 'Servidores físicos y de virtualización',
        },
    });

    const catMonitor = await prisma.categoriaActivo.create({
        data: {
            nombre: 'Monitor',
            descripcion: 'Monitores LCD/LED de escritorio',
        },
    });

    const catUPS = await prisma.categoriaActivo.create({
        data: {
            nombre: 'UPS / Regulador',
            descripcion: 'Sistemas de alimentación ininterrumpida',
        },
    });

    console.log('  ✅ 7 categorías de activo creadas.\n');

    // ===========================================================================
    // 4. CATEGORÍAS DE PROBLEMA
    //    Cada categoría lleva la prioridad sugerida tipada con el enum Prioridad.
    // ===========================================================================
    console.log('🗂️  Creando categorías de problema...');

    const catConectividad = await prisma.categoriaProblema.create({
        data: {
            nombre: 'Falla de Conectividad',
            descripcion: 'Corte de internet, falla de red local o VPN',
            prioridad_sugerida: Prioridad.CRITICA,
        },
    });

    const catSistema = await prisma.categoriaProblema.create({
        data: {
            nombre: 'Error en Sistema Municipal',
            descripcion: 'SIGA, SIAF, SAT u otros sistemas no responden o presentan errores',
            prioridad_sugerida: Prioridad.ALTA,
        },
    });

    const catHardware = await prisma.categoriaProblema.create({
        data: {
            nombre: 'Falla de Hardware',
            descripcion: 'Equipo no enciende, pantalla dañada, disco duro, teclado, etc.',
            prioridad_sugerida: Prioridad.ALTA,
        },
    });

    const catSoftwareGral = await prisma.categoriaProblema.create({
        data: {
            nombre: 'Error de Software / Aplicación',
            descripcion: 'Programas de ofimática, PDF, antivirus u otras aplicaciones',
            prioridad_sugerida: Prioridad.MEDIA,
        },
    });

    const catImpresion = await prisma.categoriaProblema.create({
        data: {
            nombre: 'Problemas de Impresión',
            descripcion: 'Impresora no imprime, atascos de papel, tóner agotado',
            prioridad_sugerida: Prioridad.MEDIA,
        },
    });

    const catAccesos = await prisma.categoriaProblema.create({
        data: {
            nombre: 'Gestión de Accesos y Contraseñas',
            descripcion: 'Bloqueo de cuenta, restablecimiento de contraseña, permisos',
            prioridad_sugerida: Prioridad.MEDIA,
        },
    });

    const catCorreo = await prisma.categoriaProblema.create({
        data: {
            nombre: 'Correo Electrónico Institucional',
            descripcion: 'Problemas de configuración, envío o recepción de correo',
            prioridad_sugerida: Prioridad.BAJA,
        },
    });

    const catSeguridad = await prisma.categoriaProblema.create({
        data: {
            nombre: 'Incidente de Seguridad',
            descripcion: 'Virus, ransomware, phishing, acceso no autorizado',
            prioridad_sugerida: Prioridad.CRITICA,
        },
    });

    console.log('  ✅ 8 categorías de problema creadas.\n');

    // ===========================================================================
    // 5. ACTIVOS — Inventario TIC (mínimo 5, se crean 10 representativos)
    // ===========================================================================
    console.log('🖥️  Creando inventario de activos TIC...');

    const activoPC1 = await prisma.activo.create({
        data: {
            nombre: 'PC Escritorio Rentas 01',
            codigo_patrimonial: 'PAT-SJB-2024-0001',
            marca: 'Dell',
            modelo: 'OptiPlex 7080',
            numero_serie: 'DELL-OPX-7080-001',
            estado: EstadoActivo.OPERATIVO,
            fecha_adquisicion: new Date('2024-03-15'),
            valor_compra: 2850.0,
            categoria_id: catPC.id,
            area_id: sgRentas.id,
            usuario_asignado_id: solRentas.id,
        },
    });

    const activoPC2 = await prisma.activo.create({
        data: {
            nombre: 'PC Escritorio RRHH 01',
            codigo_patrimonial: 'PAT-SJB-2024-0002',
            marca: 'HP',
            modelo: 'EliteDesk 800 G6',
            numero_serie: 'HP-ED800G6-0021',
            estado: EstadoActivo.OPERATIVO,
            fecha_adquisicion: new Date('2024-03-15'),
            valor_compra: 2650.0,
            categoria_id: catPC.id,
            area_id: ofRecursosHumanos.id,
            usuario_asignado_id: solRRHH.id,
        },
    });

    const activoLaptop1 = await prisma.activo.create({
        data: {
            nombre: 'Laptop Gerencia Municipal',
            codigo_patrimonial: 'PAT-SJB-2023-0045',
            marca: 'Lenovo',
            modelo: 'ThinkPad E14 Gen 4',
            numero_serie: 'LNV-E14G4-9900A',
            estado: EstadoActivo.OPERATIVO,
            fecha_adquisicion: new Date('2023-07-01'),
            valor_compra: 3900.0,
            categoria_id: catLaptop.id,
            area_id: gerenciaMunicipal.id,
        },
    });

    const activoImpresora1 = await prisma.activo.create({
        data: {
            nombre: 'Impresora Rentas 01',
            codigo_patrimonial: 'PAT-SJB-2022-0112',
            marca: 'HP',
            modelo: 'LaserJet Pro MFP M428fdw',
            numero_serie: 'HP-LJ428-5533B',
            estado: EstadoActivo.OPERATIVO,
            fecha_adquisicion: new Date('2022-11-20'),
            valor_compra: 1450.0,
            categoria_id: catImpresora.id,
            area_id: sgRentas.id,
        },
    });

    const activoServidor1 = await prisma.activo.create({
        data: {
            nombre: 'Servidor Principal SiGeTIC',
            codigo_patrimonial: 'PAT-SJB-2023-0003',
            marca: 'Dell',
            modelo: 'PowerEdge R750',
            numero_serie: 'DELL-PE750-0001',
            estado: EstadoActivo.OPERATIVO,
            fecha_adquisicion: new Date('2023-01-10'),
            valor_compra: 18500.0,
            observaciones: 'Servidor primario de aplicaciones y base de datos. Rack A1.',
            categoria_id: catServidor.id,
            area_id: oficinaTIC.id,
            usuario_asignado_id: admin.id,
        },
    });

    const activoSwitch1 = await prisma.activo.create({
        data: {
            nombre: 'Switch Core Piso 1',
            codigo_patrimonial: 'PAT-SJB-2022-0050',
            marca: 'Cisco',
            modelo: 'Catalyst 2960-X 48 GigE',
            numero_serie: 'CSC-2960X-ABX01',
            estado: EstadoActivo.OPERATIVO,
            fecha_adquisicion: new Date('2022-06-05'),
            valor_compra: 5200.0,
            categoria_id: catSwitch.id,
            area_id: oficinaTIC.id,
        },
    });

    const activoPC3 = await prisma.activo.create({
        data: {
            nombre: 'PC Escritorio Infraestructura 01',
            codigo_patrimonial: 'PAT-SJB-2024-0003',
            marca: 'Lenovo',
            modelo: 'ThinkCentre M70s',
            numero_serie: 'LNV-M70S-7712C',
            estado: EstadoActivo.EN_MANTENIMIENTO,
            fecha_adquisicion: new Date('2024-01-20'),
            valor_compra: 2400.0,
            categoria_id: catPC.id,
            area_id: sgInfraestructura.id,
            usuario_asignado_id: solInfra.id,
        },
    });

    const activoLaptop2 = await prisma.activo.create({
        data: {
            nombre: 'Laptop Soporte TIC 01',
            codigo_patrimonial: 'PAT-SJB-2024-0004',
            marca: 'HP',
            modelo: 'ProBook 450 G10',
            numero_serie: 'HP-PB450G10-3341',
            estado: EstadoActivo.OPERATIVO,
            fecha_adquisicion: new Date('2024-02-10'),
            valor_compra: 3100.0,
            categoria_id: catLaptop.id,
            area_id: oficinaTIC.id,
            usuario_asignado_id: tecnico1.id,
        },
    });

    const activoUPS1 = await prisma.activo.create({
        data: {
            nombre: 'UPS Data Center TIC',
            codigo_patrimonial: 'PAT-SJB-2023-0010',
            marca: 'APC',
            modelo: 'Smart-UPS 1500VA',
            numero_serie: 'APC-SU1500-0002',
            estado: EstadoActivo.OPERATIVO,
            fecha_adquisicion: new Date('2023-03-15'),
            valor_compra: 2200.0,
            categoria_id: catUPS.id,
            area_id: oficinaTIC.id,
        },
    });

    const activoPC4 = await prisma.activo.create({
        data: {
            nombre: 'PC Escritorio Presupuesto 01',
            codigo_patrimonial: 'PAT-SJB-2023-0088',
            marca: 'HP',
            modelo: 'ProDesk 400 G7',
            numero_serie: 'HP-PD400G7-1120',
            estado: EstadoActivo.OPERATIVO,
            fecha_adquisicion: new Date('2023-09-01'),
            valor_compra: 2300.0,
            categoria_id: catPC.id,
            area_id: ofPresupuesto.id,
            usuario_asignado_id: solPresupuesto.id,
        },
    });

    console.log('  ✅ 10 activos TIC registrados en inventario.\n');

    // // ===========================================================================
    // // 6. MANTENIMIENTOS
    // //    Vinculados a los activos creados.
    // // ===========================================================================
    // console.log('🔧 Creando registros de mantenimiento...');

    // await prisma.mantenimiento.create({
    //     data: {
    //         tipo: TipoMantenimiento.PREVENTIVO,
    //         descripcion: 'Limpieza interna de componentes, actualización de drivers y revisión de disco duro.',
    //         fecha_programada: new Date('2025-06-15T09:00:00'),
    //         estado: EstadoMantenimiento.PROGRAMADO,
    //         activo_id: activoPC1.id,
    //         tecnico_id: tecnico1.id,
    //     },
    // });

    // await prisma.mantenimiento.create({
    //     data: {
    //         tipo: TipoMantenimiento.CORRECTIVO,
    //         descripcion: 'Reemplazo de memoria RAM defectuosa (4GB DDR4). El equipo presentaba BSOD recurrente.',
    //         fecha_programada: new Date('2025-05-20T08:00:00'),
    //         fecha_realizada: new Date('2025-05-20T10:30:00'),
    //         estado: EstadoMantenimiento.FINALIZADO,
    //         observaciones: 'Se instaló módulo Kingston 8GB DDR4 2666MHz. Equipo operativo.',
    //         activo_id: activoPC3.id,
    //         tecnico_id: tecnico2.id,
    //     },
    // });

    // await prisma.mantenimiento.create({
    //     data: {
    //         tipo: TipoMantenimiento.PREVENTIVO,
    //         descripcion: 'Revisión anual del servidor: actualización de firmware, limpieza de bandejas y testeo de discos RAID.',
    //         fecha_programada: new Date('2025-07-01T07:00:00'),
    //         estado: EstadoMantenimiento.PROGRAMADO,
    //         activo_id: activoServidor1.id,
    //         tecnico_id: admin.id,
    //     },
    // });

    // await prisma.mantenimiento.create({
    //     data: {
    //         tipo: TipoMantenimiento.CORRECTIVO,
    //         descripcion: 'Sustitución de tóner y revisión del rodillo de alimentación de papel.',
    //         fecha_programada: new Date('2025-05-10T09:00:00'),
    //         fecha_realizada: new Date('2025-05-10T10:00:00'),
    //         estado: EstadoMantenimiento.FINALIZADO,
    //         observaciones: 'Tóner HP W1335A instalado. Rodillo en buen estado.',
    //         activo_id: activoImpresora1.id,
    //         tecnico_id: tecnico1.id,
    //     },
    // });

    // await prisma.mantenimiento.create({
    //     data: {
    //         tipo: TipoMantenimiento.PREVENTIVO,
    //         descripcion: 'Revisión semestral de UPS: prueba de batería, calibración y limpieza.',
    //         fecha_programada: new Date('2025-06-30T08:00:00'),
    //         estado: EstadoMantenimiento.PROGRAMADO,
    //         activo_id: activoUPS1.id,
    //         tecnico_id: tecnico2.id,
    //     },
    // });

    // console.log('  ✅ 5 registros de mantenimiento creados.\n');

    // // ===========================================================================
    // // 7. TRASLADOS
    // //    Movimientos de activos entre áreas (historial de trazabilidad).
    // // ===========================================================================
    // console.log('🚚 Creando historial de traslados...');

    // await prisma.traslado.create({
    //     data: {
    //         motivo: 'El equipo PAT-SJB-2024-0003 fue trasladado temporalmente a la Oficina TIC para diagnóstico de falla en disco duro.',
    //         activo_id: activoPC3.id,
    //         origen_area_id: sgInfraestructura.id,
    //         destino_area_id: oficinaTIC.id,
    //         usuario_autoriza_id: admin.id,
    //     },
    // });

    // await prisma.traslado.create({
    //     data: {
    //         motivo: 'Reasignación de laptop por cambio de personal en Gerencia Municipal.',
    //         activo_id: activoLaptop1.id,
    //         origen_area_id: alcaldia.id,
    //         destino_area_id: gerenciaMunicipal.id,
    //         usuario_autoriza_id: admin.id,
    //     },
    // });

    // console.log('  ✅ 2 traslados registrados.\n');

    // // ===========================================================================
    // // 8. TICKETS — Casos representativos del ciclo de vida completo
    // // ===========================================================================
    // console.log('🎫 Creando tickets de soporte...');

    // // Ticket 1: CERRADO — ciclo completo con evaluación
    // const ticket1 = await prisma.ticket.create({
    //     data: {
    //         numero_ticket: 'TIC-2025-0001',
    //         titulo: 'No se puede acceder al SIAF desde el área de Rentas',
    //         descripcion:
    //             'Desde el día de hoy el sistema SIAF no carga. Aparece un mensaje de "Error de conexión con el servidor". Otros usuarios del área tienen el mismo problema.',
    //         prioridad: Prioridad.CRITICA,
    //         estado: EstadoTicket.CERRADO,
    //         solicitante_id: solRentas.id,
    //         tecnico_id: tecnico1.id,
    //         activo_id: activoPC1.id,
    //         categoria_id: catSistema.id,
    //         area_id: sgRentas.id,
    //         fecha_asignacion: new Date('2025-05-01T08:35:00'),
    //         fecha_resolucion: new Date('2025-05-01T11:10:00'),
    //         tiempo_atencion_min: 155,
    //         solucion_aplicada:
    //             'Se identificó que el servicio de DNS local había caído. Se reinició el servidor DNS en el switch core y se actualizaron las configuraciones de los equipos afectados. Sistema SIAF operativo.',
    //     },
    // });

    // // Seguimiento del ticket 1
    // await prisma.seguimientoTicket.create({
    //     data: {
    //         tipo_accion: TipoAccion.CREACION,
    //         comentario: 'Ticket registrado por el solicitante.',
    //         estado_nuevo: EstadoTicket.PENDIENTE,
    //         es_publico: true,
    //         fecha: new Date('2025-05-01T08:15:00'),
    //         ticket_id: ticket1.id,
    //         usuario_id: solRentas.id,
    //     },
    // });

    // await prisma.seguimientoTicket.create({
    //     data: {
    //         tipo_accion: TipoAccion.ASIGNACION,
    //         comentario: 'Ticket asignado al técnico Yeico Barrientos por prioridad CRÍTICA.',
    //         estado_anterior: EstadoTicket.PENDIENTE,
    //         estado_nuevo: EstadoTicket.ASIGNADO,
    //         es_publico: true,
    //         fecha: new Date('2025-05-01T08:35:00'),
    //         ticket_id: ticket1.id,
    //         usuario_id: admin.id,
    //     },
    // });

    // await prisma.seguimientoTicket.create({
    //     data: {
    //         tipo_accion: TipoAccion.CAMBIO_ESTADO,
    //         comentario: 'Iniciando diagnóstico en el área de Rentas. Se detecta falla en servicio DNS.',
    //         estado_anterior: EstadoTicket.ASIGNADO,
    //         estado_nuevo: EstadoTicket.EN_PROGRESO,
    //         es_publico: true,
    //         fecha: new Date('2025-05-01T08:50:00'),
    //         ticket_id: ticket1.id,
    //         usuario_id: tecnico1.id,
    //     },
    // });

    // await prisma.seguimientoTicket.create({
    //     data: {
    //         tipo_accion: TipoAccion.RESOLUCION,
    //         comentario: 'Servicio DNS reiniciado. Se verificó acceso al SIAF desde 3 equipos del área. Solución aplicada correctamente.',
    //         estado_anterior: EstadoTicket.EN_PROGRESO,
    //         estado_nuevo: EstadoTicket.RESUELTO,
    //         es_publico: true,
    //         fecha: new Date('2025-05-01T11:10:00'),
    //         ticket_id: ticket1.id,
    //         usuario_id: tecnico1.id,
    //     },
    // });

    // // Evaluación del ticket 1
    // await prisma.evaluacion.create({
    //     data: {
    //         calificacion: 5,
    //         comentario: 'Excelente atención, respuesta muy rápida y solución efectiva.',
    //         fecha: new Date('2025-05-01T13:00:00'),
    //         ticket_id: ticket1.id,
    //         solicitante_id: solRentas.id,
    //     },
    // });

    // // ────────────────────────────────────────────────────────────────────────────

    // // Ticket 2: EN_PROGRESO — diagnóstico activo
    // const ticket2 = await prisma.ticket.create({
    //     data: {
    //         numero_ticket: 'TIC-2025-0002',
    //         titulo: 'Laptop del área de Infraestructura no enciende',
    //         descripcion:
    //             'La laptop ThinkCentre M70s no enciende desde esta mañana. Se intentó cargar pero el LED de carga no se activa.',
    //         prioridad: Prioridad.ALTA,
    //         estado: EstadoTicket.EN_PROGRESO,
    //         solicitante_id: solInfra.id,
    //         tecnico_id: tecnico2.id,
    //         activo_id: activoPC3.id,
    //         categoria_id: catHardware.id,
    //         area_id: sgInfraestructura.id,
    //         fecha_asignacion: new Date('2025-05-06T09:00:00'),
    //     },
    // });

    // await prisma.seguimientoTicket.create({
    //     data: {
    //         tipo_accion: TipoAccion.CREACION,
    //         estado_nuevo: EstadoTicket.PENDIENTE,
    //         es_publico: true,
    //         fecha: new Date('2025-05-06T08:30:00'),
    //         ticket_id: ticket2.id,
    //         usuario_id: solInfra.id,
    //     },
    // });

    // await prisma.seguimientoTicket.create({
    //     data: {
    //         tipo_accion: TipoAccion.ASIGNACION,
    //         comentario: 'Asignado a Luis Cárdenas para diagnóstico de hardware.',
    //         estado_anterior: EstadoTicket.PENDIENTE,
    //         estado_nuevo: EstadoTicket.ASIGNADO,
    //         es_publico: true,
    //         fecha: new Date('2025-05-06T09:00:00'),
    //         ticket_id: ticket2.id,
    //         usuario_id: admin.id,
    //     },
    // });

    // await prisma.seguimientoTicket.create({
    //     data: {
    //         tipo_accion: TipoAccion.CAMBIO_ESTADO,
    //         comentario: 'Equipo recibido en el taller TIC. Se sospecha falla en la fuente de alimentación interna.',
    //         estado_anterior: EstadoTicket.ASIGNADO,
    //         estado_nuevo: EstadoTicket.EN_PROGRESO,
    //         es_publico: true,
    //         fecha: new Date('2025-05-06T10:30:00'),
    //         ticket_id: ticket2.id,
    //         usuario_id: tecnico2.id,
    //     },
    // });

    // // ────────────────────────────────────────────────────────────────────────────

    // // Ticket 3: PENDIENTE — recién creado, sin asignar
    // const ticket3 = await prisma.ticket.create({
    //     data: {
    //         numero_ticket: 'TIC-2025-0003',
    //         titulo: 'Impresora de Fiscalización no imprime en red',
    //         descripcion:
    //             'La impresora del área de Fiscalización no responde desde los equipos en red. Solo funciona con USB directo. Se necesita resolverlo urgente por vencimiento de expedientes.',
    //         prioridad: Prioridad.MEDIA,
    //         estado: EstadoTicket.PENDIENTE,
    //         solicitante_id: solFiscal.id,
    //         categoria_id: catImpresion.id,
    //         area_id: sgFiscalizacion.id,
    //     },
    // });

    // await prisma.seguimientoTicket.create({
    //     data: {
    //         tipo_accion: TipoAccion.CREACION,
    //         estado_nuevo: EstadoTicket.PENDIENTE,
    //         es_publico: true,
    //         fecha: new Date('2025-05-07T08:00:00'),
    //         ticket_id: ticket3.id,
    //         usuario_id: solFiscal.id,
    //     },
    // });

    // // ────────────────────────────────────────────────────────────────────────────

    // // Ticket 4: EN_ESPERA — esperando respuesta del solicitante
    // const ticket4 = await prisma.ticket.create({
    //     data: {
    //         numero_ticket: 'TIC-2025-0004',
    //         titulo: 'Error al generar reporte mensual en el SAT',
    //         descripcion:
    //             'El sistema SAT muestra un error "Datos inconsistentes en el módulo de cobranza" al intentar generar el reporte del mes de abril.',
    //         prioridad: Prioridad.ALTA,
    //         estado: EstadoTicket.EN_ESPERA,
    //         solicitante_id: solRentas.id,
    //         tecnico_id: tecnico1.id,
    //         categoria_id: catSistema.id,
    //         area_id: sgRentas.id,
    //         fecha_asignacion: new Date('2025-05-05T10:00:00'),
    //     },
    // });

    // await prisma.seguimientoTicket.create({
    //     data: {
    //         tipo_accion: TipoAccion.CREACION,
    //         estado_nuevo: EstadoTicket.PENDIENTE,
    //         es_publico: true,
    //         fecha: new Date('2025-05-05T09:30:00'),
    //         ticket_id: ticket4.id,
    //         usuario_id: solRentas.id,
    //     },
    // });

    // await prisma.seguimientoTicket.create({
    //     data: {
    //         tipo_accion: TipoAccion.CAMBIO_ESTADO,
    //         comentario:
    //             'Se requiere que el solicitante proporcione el log de error completo y el período exacto del reporte para continuar el diagnóstico.',
    //         estado_anterior: EstadoTicket.EN_PROGRESO,
    //         estado_nuevo: EstadoTicket.EN_ESPERA,
    //         es_publico: true,
    //         fecha: new Date('2025-05-05T14:00:00'),
    //         ticket_id: ticket4.id,
    //         usuario_id: tecnico1.id,
    //     },
    // });

    // // ────────────────────────────────────────────────────────────────────────────

    // // Ticket 5: RESUELTO — esperando evaluación del solicitante
    // const ticket5 = await prisma.ticket.create({
    //     data: {
    //         numero_ticket: 'TIC-2025-0005',
    //         titulo: 'Restablecimiento de contraseña del correo institucional',
    //         descripcion: 'No puedo acceder a mi correo institucional. El sistema indica que la contraseña es incorrecta.',
    //         prioridad: Prioridad.BAJA,
    //         estado: EstadoTicket.RESUELTO,
    //         solicitante_id: solPresupuesto.id,
    //         tecnico_id: tecnico2.id,
    //         categoria_id: catAccesos.id,
    //         area_id: ofPresupuesto.id,
    //         fecha_asignacion: new Date('2025-05-04T11:00:00'),
    //         fecha_resolucion: new Date('2025-05-04T11:40:00'),
    //         tiempo_atencion_min: 40,
    //         solucion_aplicada:
    //             'Se restableció la contraseña del correo institucional del usuario y se configuró la verificación en dos pasos. Se brindó capacitación básica de 10 minutos sobre seguridad de cuentas.',
    //     },
    // });

    // await prisma.seguimientoTicket.create({
    //     data: {
    //         tipo_accion: TipoAccion.CREACION,
    //         estado_nuevo: EstadoTicket.PENDIENTE,
    //         es_publico: true,
    //         fecha: new Date('2025-05-04T10:45:00'),
    //         ticket_id: ticket5.id,
    //         usuario_id: solPresupuesto.id,
    //     },
    // });

    // await prisma.seguimientoTicket.create({
    //     data: {
    //         tipo_accion: TipoAccion.RESOLUCION,
    //         comentario: 'Contraseña restablecida y acceso verificado. Ticket resuelto, pendiente de evaluación del usuario.',
    //         estado_anterior: EstadoTicket.EN_PROGRESO,
    //         estado_nuevo: EstadoTicket.RESUELTO,
    //         es_publico: true,
    //         fecha: new Date('2025-05-04T11:40:00'),
    //         ticket_id: ticket5.id,
    //         usuario_id: tecnico2.id,
    //     },
    // });

    // console.log('  ✅ 5 tickets creados con seguimiento completo.\n');

    // ===========================================================================
    // 9. NOTIFICACIONES — Cola de email para el job node-cron
    // ===========================================================================
    // console.log('📧 Creando cola de notificaciones...');

    // await prisma.notificacion.create({
    //     data: {
    //         tipo: TipoNotificacion.CREACION_TICKET,
    //         asunto: '[SiGeTIC] Ticket TIC-2025-0003 registrado correctamente',
    //         cuerpo: `<p>Su ticket <strong>TIC-2025-0003</strong> ha sido registrado. Un técnico será asignado a la brevedad.</p>`,
    //         estado: EstadoNotificacion.ENVIADO,
    //         fecha_envio: new Date('2025-05-07T08:01:00'),
    //         ticket_id: ticket3.id,
    //         destinatario_id: solFiscal.id,
    //     },
    // });

    // await prisma.notificacion.create({
    //     data: {
    //         tipo: TipoNotificacion.CAMBIO_ESTADO,
    //         asunto: '[SiGeTIC] Ticket TIC-2025-0004 — En espera de información',
    //         cuerpo: `<p>Su ticket <strong>TIC-2025-0004</strong> está <strong>EN ESPERA</strong>. El técnico requiere información adicional de su parte para continuar.</p>`,
    //         estado: EstadoNotificacion.ENVIADO,
    //         fecha_envio: new Date('2025-05-05T14:01:00'),
    //         ticket_id: ticket4.id,
    //         destinatario_id: solRentas.id,
    //     },
    // });

    // await prisma.notificacion.create({
    //     data: {
    //         tipo: TipoNotificacion.RESOLUCION_TICKET,
    //         asunto: '[SiGeTIC] Ticket TIC-2025-0005 — Resuelto, por favor evalúe la atención',
    //         cuerpo: `<p>Su ticket <strong>TIC-2025-0005</strong> ha sido <strong>RESUELTO</strong>. Le invitamos a evaluar la atención recibida ingresando al sistema.</p>`,
    //         estado: EstadoNotificacion.PENDIENTE,
    //         ticket_id: ticket5.id,
    //         destinatario_id: solPresupuesto.id,
    //     },
    // });

    // await prisma.notificacion.create({
    //     data: {
    //         tipo: TipoNotificacion.MANTENIMIENTO_PROXIMO,
    //         asunto: '[SiGeTIC] Mantenimiento preventivo programado en 7 días — PAT-SJB-2024-0001',
    //         cuerpo: `<p>El activo <strong>Dell OptiPlex 7080 (PAT-SJB-2024-0001)</strong> tiene un mantenimiento preventivo programado para el <strong>15 de junio de 2025</strong>.</p>`,
    //         estado: EstadoNotificacion.PENDIENTE,
    //         ticket_id: ticket1.id, // referencia institucional mínima requerida por FK
    //         destinatario_id: tecnico1.id,
    //     },
    // });

    // console.log('  ✅ 4 notificaciones en cola creadas.\n');

    // ===========================================================================
    // RESUMEN
    // ===========================================================================
    console.log('═══════════════════════════════════════════════════════════');
    console.log('🌱  SEED COMPLETADO — SiGeTIC listo para demo/QA');
    console.log('───────────────────────────────────────────────────────────');
    console.log('  Áreas creadas       : 33 (organigrama completo)');
    console.log('  Usuarios            : 8 (1 admin, 2 técnicos, 5 solicitantes)');
    console.log('  Categorías de activo: 7');
    console.log('  Categorías problema : 8');
    console.log('  Activos TIC         : 10');
    // console.log('  Mantenimientos      : 5');
    // console.log('  Traslados           : 2');
    // console.log('  Tickets             : 5 (todos los estados representados)');
    // console.log('  Evaluaciones        : 1');
    // console.log('  Notificaciones      : 4');
    console.log('───────────────────────────────────────────────────────────');
    console.log('  Credenciales de acceso:');
    console.log('  Admin     → admin.ti@sjb.gob.pe       / Admin@2026');
    console.log('  Técnico 1 → yeico.soporte@sjb.gob.pe  / Tecnico@2026');
    console.log('  Técnico 2 → luis.soporte@sjb.gob.pe   / Tecnico@2026');
    console.log('  Solicitante → ana.rentas@sjb.gob.pe   / Solicitante@2026');
    console.log('═══════════════════════════════════════════════════════════\n');
}

main()
    .catch((e) => {
        console.error('❌ Error fatal en el seeder:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });