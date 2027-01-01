# SIGESTIC-SJB

**Sistema Integrado de Gestión de Soporte Técnico e Inventario TIC**
Municipalidad Distrital de San Juan Bautista — Ayacucho, Perú

SIGETIC-SJB es una aplicación web que unifica en una sola plataforma la **mesa de ayuda (Help Desk)** y el **control del inventario de bienes tecnológicos (TIC)** de la Oficina de Tecnologías de Información y Comunicación de la municipalidad. Reemplaza la atención informal de incidencias (mensajería, llamadas y visitas) por un proceso registrado, trazable y medible, alineado con las prácticas de *gestión de incidentes*, *mesa de servicio* y *gestión de activos de TI* de **ITIL 4**.

El sistema fue desarrollado como proyecto de prácticas preprofesionales (12 de enero – 13 de mayo de 2026) aplicando el marco ágil **Scrum**, en cinco Sprints de tres semanas.

---

## Tabla de contenidos

1. [Características principales](#1-características-principales)
2. [Arquitectura](#2-arquitectura)
3. [Stack tecnológico](#3-stack-tecnológico)
4. [Estructura del monorepo](#4-estructura-del-monorepo)
5. [Modelo de datos](#5-modelo-de-datos)
6. [Reglas de negocio centrales](#6-reglas-de-negocio-centrales)
7. [Seguridad](#7-seguridad)
8. [Notificaciones y tiempo real](#8-notificaciones-y-tiempo-real)
9. [Roles y permisos](#9-roles-y-permisos)
10. [Requisitos previos](#10-requisitos-previos)
11. [Instalación y puesta en marcha](#11-instalación-y-puesta-en-marcha)
12. [Variables de entorno](#12-variables-de-entorno)
13. [Scripts disponibles](#13-scripts-disponibles)
14. [Calidad y pruebas](#14-calidad-y-pruebas)
15. [Convenciones del proyecto](#15-convenciones-del-proyecto)
16. [Alcance y limitaciones](#16-alcance-y-limitaciones)
17. [Autoría y licencia](#17-autoría-y-licencia)

---

## 1. Características principales

### Módulo Help Desk

- Registro y seguimiento de tickets con numeración automática `TIC-AAAA-NNNN`, con correlativo que se reinicia cada año.
- Ciclo de vida de **siete estados auditables**: `PENDIENTE → ASIGNADO → EN_PROGRESO → [EN_ESPERA] → RESUELTO → CERRADO`, con `CANCELADO` disponible con justificación.
- Priorización en cuatro niveles (`BAJA`, `MEDIA`, `ALTA`, `CRITICA`), con prioridad sugerida por categoría de problema.
- Historial de seguimiento de solo inserción (asignaciones, cambios de estado, comentarios públicos e internos).
- Adjuntos por ticket (procesados con Multer), con nombre, tipo MIME y tamaño.
- Medición automática del tiempo de atención, persistido para su consulta en reportes.
- Evaluación de satisfacción del solicitante (1 a 5) que cierra el ticket.

### Módulo Inventario TIC

- Registro de activos con **código patrimonial único**, categoría, área, usuario asignado, estado e imagen del equipo.
- Estados del activo: `OPERATIVO`, `EN_MANTENIMIENTO`, `DE_BAJA`, `EN_ALMACEN`.
- Mantenimientos preventivos y correctivos con ciclo `PROGRAMADO → EN_EJECUCION → FINALIZADO / CANCELADO`.
- Traslados de activos entre áreas, con actualización transaccional de la ubicación.
- Ficha del activo con historial de tickets, traslados y mantenimientos.

### Integración y analítica

- Un ticket puede vincularse a un activo: desde cualquier equipo se consulta su historial de incidencias.
- Jerarquía organizacional recursiva de áreas (Gerencia → Subgerencia → Unidad), con un responsable por área.
- **Dashboards diferenciados por rol** (solicitante, técnico y administrador) con indicadores, gráficos y alertas.
- **Cuatro reportes** —tickets, inventario, mantenimientos y rendimiento por técnico— con filtros y exportación a **PDF y Excel**.
- Notificaciones en tiempo real (campana) mediante WebSockets y cola de correo electrónico.
- Interfaz responsiva con modo claro y oscuro.

---

## 2. Arquitectura

SIGETIC-SJB sigue una arquitectura cliente-servidor: una **SPA** en React consume una **API REST** y recibe eventos en tiempo real por **WebSocket**. La API persiste en PostgreSQL mediante Prisma y utiliza Redis para la cola de correos y el limitador de intentos de autenticación.

```mermaid
flowchart LR
    U[Navegador<br/>SPA React + TypeScript] -- HTTP / JSON --> API
    U <-- WebSocket<br/>Socket.IO --> API
    subgraph API[API Node.js + Express + TypeScript]
        R[Rutas y controladores] --> S[Servicios<br/>reglas de negocio y transacciones]
        S --> P[Prisma ORM]
        S --> Q[Cola BullMQ]
    end
    P --> DB[(PostgreSQL)]
    Q --> RD[(Redis)]
    API -- limitador de intentos --> RD
    Q --> W[Worker de correo<br/>Nodemailer]
    W -.-> SMTP[Servidor SMTP<br/>opcional]
```

**Arquitectura en capas del backend.** Cada módulo agrupa controlador, rutas, esquema de validación (Zod) y servicio. Las rutas y controladores traducen el protocolo HTTP; el servicio concentra las reglas de negocio y las transacciones; Prisma encapsula el acceso a datos.

---

## 3. Stack tecnológico

| Capa | Tecnología |
|---|---|
| Frontend | React, TypeScript, Vite |
| Estado y datos (cliente) | TanStack Query (estado del servidor), Zustand (estado local) |
| Estilos | Tailwind CSS con tokens de diseño en variables CSS (modo claro/oscuro) |
| Backend | Node.js, Express, TypeScript (modo estricto) |
| Validación | Zod (v4) en el borde de cada ruta |
| ORM y base de datos | Prisma ORM, PostgreSQL |
| Autenticación | JWT, bcrypt |
| Tiempo real | Socket.IO (WebSocket) |
| Cola y caché en memoria | Redis, BullMQ |
| Correo | Nodemailer |
| Carga de archivos | Multer |
| Pruebas | Vitest |
| Calidad estática | TypeScript (`tsc`), ESLint |
| Monorepo y contenedores | pnpm workspaces, Docker / Docker Compose |

---

## 4. Estructura del monorepo

```
SIGESTIC-SJB/
├── api/                          # Backend (Node.js + Express + Prisma)
│   ├── prisma/
│   │   ├── schema.prisma         # Modelos, enums e índices
│   │   ├── migrations/           # 6 migraciones versionadas
│   │   ├── seed.ts               # Datos base
│   │   └── seed-demo.ts          # Datos de demostración
│   ├── uploads/                  # Archivos subidos (activos, adjuntos)
│   └── src/
│       ├── modules/              # 10 módulos por contexto de negocio
│       │   ├── auth/             # Login, JWT y limitador de intentos
│       │   ├── usuario/          # Usuarios, roles y estado activo
│       │   ├── configuracion/    # Áreas y categorías
│       │   ├── catalogo/         # Catálogos para selectores de la UI
│       │   ├── ticket/           # Ciclo de vida, asignación, evaluación, tiempos
│       │   ├── activo/           # Inventario, imagen, traslados
│       │   ├── mantenimiento/    # Programación, finalización, cancelación
│       │   ├── notificacion/     # Notificaciones persistidas y lectura
│       │   ├── dashboard/        # Indicadores y gráficos por rol
│       │   └── reporte/          # Cuatro reportes con filtros
│       └── shared/
│           ├── config/           # Entorno, Prisma, Redis y colas
│           ├── errors/           # Jerarquía de errores de dominio
│           ├── middlewares/      # Auth, validación, upload, manejo de errores
│           ├── sockets/          # Servidor, autenticación y emisor Socket.IO
│           ├── utils/            # Fechas, paginación, logger, correo, UUID
│           └── workers/          # Worker de correo (BullMQ)
├── web/                          # Frontend (React + TypeScript + Vite)
│   └── src/
│       ├── components/           # layout/ y ui/ (componentes reutilizables)
│       ├── context/              # Auth, Socket y Tema
│       ├── features/             # 10 funcionalidades por contexto
│       │   ├── auth/  catalogos/  configuracion/  dashboard/
│       │   ├── inventario/  mantenimientos/  notificaciones/
│       │   └── reportes/  tickets/  usuarios/
│       ├── hooks/  routes/  store/  styles/  types/  utils/
├── scripts/                      # Utilidades (generador de árbol, migración a Zod v4)
├── docker-compose.yml            # PostgreSQL y Redis del entorno de desarrollo
├── pnpm-workspace.yaml           # Definición de workspaces (api, web)
└── package.json                  # Scripts comunes de verificación
```

Cada funcionalidad del frontend contiene su capa de acceso a la API, sus *hooks* de consulta, sus componentes y sus páginas.

---

## 5. Modelo de datos

El esquema Prisma (`api/prisma/schema.prisma`) define **13 entidades** y **9 enumeraciones** sobre PostgreSQL. Las seis migraciones versionadas documentan la evolución del esquema.

### Entidades

| Dominio | Modelo | Descripción |
|---|---|---|
| Organización | `Area` | Jerarquía recursiva, con responsable único por área. |
| | `Usuario` | Actor del sistema con rol, área y estado activo; contraseña con hash bcrypt. |
| Catálogos | `CategoriaActivo` | Clasificación del parque tecnológico. |
| | `CategoriaProblema` | Tipos de incidencia, con prioridad sugerida opcional. |
| Inventario | `Activo` | Bien TIC con código patrimonial único, estado, imagen, categoría, área y usuario asignado. |
| | `Mantenimiento` | Intervención preventiva o correctiva, con técnico y persona que la programó. |
| | `Traslado` | Movimiento de un activo entre dos áreas, con motivo y autorizador. |
| Help Desk | `Ticket` | Núcleo de la mesa de ayuda; vinculable a un activo. |
| | `SeguimientoTicket` | Historial inmutable con estado anterior/nuevo y visibilidad pública o interna. |
| | `AdjuntoTicket` | Archivos adjuntos con nombre, ruta, tipo y tamaño. |
| | `Evaluacion` | Calificación 1–5 del solicitante; máximo una por ticket. |
| | `TicketContador` | Correlativo anual para la numeración `TIC-AAAA-NNNN`. |
| Notificaciones | `Notificacion` | Aviso persistido para la campana, con control de lectura y auditoría del envío de correo. |

### Enumeraciones

| Enum | Valores |
|---|---|
| `RolUsuario` | `SOLICITANTE`, `TECNICO`, `ADMINISTRADOR` |
| `EstadoTicket` | `PENDIENTE`, `ASIGNADO`, `EN_PROGRESO`, `EN_ESPERA`, `RESUELTO`, `CERRADO`, `CANCELADO` |
| `Prioridad` | `BAJA`, `MEDIA`, `ALTA`, `CRITICA` |
| `TipoAccion` | `CREACION`, `ASIGNACION`, `CAMBIO_ESTADO`, `COMENTARIO`, `RESOLUCION`, `EVALUACION` |
| `EstadoActivo` | `OPERATIVO`, `EN_MANTENIMIENTO`, `DE_BAJA`, `EN_ALMACEN` |
| `TipoMantenimiento` | `PREVENTIVO`, `CORRECTIVO` |
| `EstadoMantenimiento` | `PROGRAMADO`, `EN_EJECUCION`, `FINALIZADO`, `CANCELADO` |
| `EstadoNotificacion` | `PENDIENTE`, `ENVIADO`, `FALLIDO` |
| `TipoNotificacion` | `CREACION_TICKET`, `ASIGNACION_TICKET`, `CAMBIO_ESTADO`, `COMENTARIO_PUBLICO`, `RESOLUCION_TICKET`, `CIERRE_TICKET`, `MANTENIMIENTO_PROXIMO`, `MANTENIMIENTO_ASIGNADO`, `MANTENIMIENTO_COMPLETADO` |

### Decisiones de diseño

- **Enums en lugar de cadenas libres:** todo campo de estado es una enumeración de base de datos, lo que impide valores inconsistentes. `EstadoNotificacion` reemplaza a un simple booleano `enviado`, distinguiendo *pendiente* de *fallido*.
- **Identificadores UUID** como llave primaria en todas las entidades.
- **Índices** en todas las llaves foráneas y en los campos de filtrado frecuente, incluidos índices compuestos (`estado + prioridad` en tickets, `estado + fecha_programada` en mantenimientos, `destinatario_id + leida` en notificaciones).
- **Reglas de borrado explícitas** (`Restrict`, `SetNull`, `Cascade`) según el significado de cada relación.
- **Historial de solo inserción:** `SeguimientoTicket` nunca se actualiza ni se elimina.
- **Notificación polimórfica controlada:** `Notificacion` referencia opcionalmente a un ticket **o** a un mantenimiento.
- **Convención `snake_case`** en la base de datos mediante `@@map`.

---

## 6. Reglas de negocio centrales

**Ciclo de vida del ticket.** Cada transición registra su fecha (asignación, primer inicio de atención, resolución) y genera una entrada inmutable en el historial. `EN_ESPERA` bloquea la atención mientras se aguarda respuesta del solicitante o insumos; `CANCELADO` exige justificación.

**Numeración y tiempos.** El número `TIC-AAAA-NNNN` se genera con `TicketContador` dentro de la misma transacción que crea el ticket. El tiempo de atención se calcula al resolver (`fecha_resolucion − fecha_inicio_atencion`, en minutos) y se persiste en el ticket.

**Control de concurrencia optimista.** Cada transición de estado se escribe de forma condicionada: solo se aplica si el ticket sigue en el estado y con el técnico que se leyeron. Si otra petición se adelantó, la API responde `409 Conflict` y la interfaz invita a actualizar la vista.

**Evaluación e integridad.** Solo un ticket `RESUELTO` puede evaluarse, con una única evaluación por ticket (restricción `UNIQUE`). Al registrarla, el servicio cambia el ticket a `CERRADO` **en la misma transacción**. El sistema no cierra tickets automáticamente por el paso del tiempo.

**Inventario.** El registro de un traslado actualiza el área del activo y crea el traslado en una única transacción. Al finalizar un mantenimiento se registra la fecha real y se notifica a quien lo programó.

---

## 7. Seguridad

La seguridad reside en el backend; la interfaz solo refleja los permisos para mostrar u ocultar acciones.

| Control | Implementación |
|---|---|
| Contraseñas | Hash con **bcrypt**; nunca se almacenan en texto plano. |
| Sesión | **JWT** firmado usado solo para identificar al usuario; en cada petición se relee rol, área y estado activo desde la base de datos, de modo que desactivar una cuenta o cambiar un rol surte efecto inmediato. |
| Autorización | Control de acceso por rol (RBAC) en rutas y reglas de servicio; guardas de ruta en la interfaz. |
| Protección del login | Limitador de intentos **por cuenta y por IP** respaldado en Redis, con bloqueo temporal y cuenta regresiva en pantalla; mensajes de error genéricos que no revelan si una cuenta existe. |
| Validación de entradas | Esquemas **Zod** que rechazan datos mal formados en el borde de la API. |
| Manejo de errores | Jerarquía de errores de dominio (`AppError`) y traducción explícita de errores de Prisma; no se exponen mensajes internos de la base de datos (CWE-209). |
| WebSockets | Middleware de autenticación en el servidor Socket.IO, con salas por usuario y de técnicos. |
| Configuración | Secretos y parámetros en variables de entorno centralizadas, fuera del código. |

---

## 8. Notificaciones y tiempo real

Cada acción de negocio relevante sigue un flujo orientado a eventos:

1. Se **persiste** una `Notificacion` con control de lectura (campana de la interfaz).
2. Se emite un **evento Socket.IO** a la sala del destinatario (`sala por usuario`) o a la sala común del personal técnico, de modo que la interfaz se actualiza sin recargar la página.
3. Si corresponde, se encola un **trabajo de correo** en BullMQ (Redis); un *worker* lo envía con Nodemailer y registra el estado (`PENDIENTE`, `ENVIADO`, `FALLIDO`) y el detalle del error, lo que permite reintentos y auditoría.

Un indicador verifica que el SMTP esté configurado; si no lo está, el sistema opera con normalidad con las notificaciones dentro de la aplicación.

---

## 9. Roles y permisos

| Rol | Descripción |
|---|---|
| `SOLICITANTE` | Cualquier oficina municipal: crea tickets, consulta su estado y comentarios públicos, y evalúa la atención recibida. |
| `TECNICO` | Personal TIC: gestiona los tickets, el inventario, los mantenimientos y los traslados. |
| `ADMINISTRADOR` | Jefe TIC: acceso total, administración de usuarios y catálogos, y generación de reportes. |

Cada rol accede a un dashboard propio y a un menú restringido a las opciones que su rol permite.

---

## 10. Requisitos previos

- [Node.js](https://nodejs.org/) 20 LTS o superior
- [pnpm](https://pnpm.io/)
- [Docker](https://www.docker.com/) y Docker Compose (para PostgreSQL y Redis)
- Opcional: un servidor SMTP para el envío de correos

---

## 11. Instalación y puesta en marcha

```bash
# 1. Clonar el repositorio
git clone https://github.com/jeycodev-bar/sigestic-sjb.git
cd sigestic-sjb

# 2. Instalar dependencias de todos los workspaces
pnpm install

# 3. Levantar PostgreSQL y Redis
docker compose up -d

# 4. Configurar variables de entorno
cp .env.example .env
cp api/.env.example api/.env
cp web/.env.example web/.env
# Editar los valores según su entorno (ver sección 12)

# 5. Aplicar migraciones y generar el cliente de Prisma
cd api
pnpm prisma migrate dev
pnpm prisma generate

# 6. Cargar datos iniciales (catálogos, áreas y usuario administrador)
pnpm prisma db seed
cd ..

# 7. Iniciar backend y frontend (en terminales separadas)
pnpm --filter api dev
pnpm --filter web dev
```

`api/prisma/seed.ts` carga los datos base y `api/prisma/seed-demo.ts` carga datos de demostración (tickets, activos y usuarios de ejemplo) útiles para recorrer el sistema sin información real.

---

## 12. Variables de entorno

Cada workspace incluye un archivo `.env.example` con la lista completa y vigente de variables; copie y ajuste los valores. Las categorías principales son:

| Grupo | Variables (ejemplo) | Descripción |
|---|---|---|
| Base de datos | `DATABASE_URL` | Cadena de conexión a PostgreSQL. |
| Servidor | `PORT` | Puerto de la API. |
| Autenticación | `JWT_SECRET` | Clave de firma de los tokens. Use un valor largo y aleatorio. |
| Redis | `REDIS_*` | Conexión a Redis (cola de correo y limitador de intentos). |
| Correo (opcional) | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Si no se definen, solo operan las notificaciones dentro de la aplicación. |
| Frontend (`web/.env`) | `VITE_*` | URL de la API y del servidor de WebSocket. |

> **Importante:** los archivos `.env` contienen secretos y no deben versionarse. Solo se publican los `.env.example`.

---

## 13. Scripts disponibles

Desde la raíz del monorepo:

| Comando | Descripción |
|---|---|
| `pnpm install` | Instala dependencias de todos los workspaces. |
| `pnpm typecheck` | Verificación de tipos: `tsc -b` (web) y `tsc --noEmit` (api). |
| `pnpm lint` | ESLint en `api` y `web`. |
| `pnpm test` | Suite de Vitest en `api` y `web`. |
| `pnpm --filter api dev` | Inicia la API en modo desarrollo. |
| `pnpm --filter web dev` | Inicia el frontend (Vite con HMR). |
| `pnpm --filter web build` | Genera el build de producción del frontend. |
| `pnpm --filter api prisma studio` | Abre Prisma Studio para explorar la base de datos. |

La verificación completa se ejecuta con:

```bash
pnpm typecheck && pnpm lint && pnpm test
```

---

## 14. Calidad y pruebas

| Verificación | Resultado |
|---|---|
| `pnpm typecheck` | `web` (`tsc -b`) y `api` (`tsc --noEmit`): sin errores |
| `pnpm lint` | `api` y `web` (`eslint .`): sin errores |
| `pnpm test` — API | 11 archivos, **204 pruebas** aprobadas |
| `pnpm test` — Web | 2 archivos, **29 pruebas** aprobadas |

Las pruebas de mayor peso cubren el servicio y los estados del ticket (núcleo de las reglas de negocio), la autenticación y sus middlewares, los sockets y las utilidades. Además se realizaron pruebas de integración con PostgreSQL real, pruebas funcionales de caja negra y pruebas de aceptación con el Product Owner.

---

## 15. Convenciones del proyecto

- **Base de datos:** `snake_case`; todas las tablas y enums mapeados explícitamente con `@@map`.
- **Identificadores:** UUID como llave primaria.
- **Integridad referencial:** políticas `onDelete` explícitas según la criticidad de la relación.
- **Auditoría:** `fecha_creacion` y `fecha_actualizacion` en las entidades relevantes.
- **Índices:** en todas las llaves foráneas y campos de filtrado frecuente, con índices compuestos para consultas de reportes.
- **Organización del código:** módulos por contexto de negocio en el backend y funcionalidades por contexto en el frontend.
- **Tipado estricto:** TypeScript en modo estricto en ambos workspaces.

---

## 16. Alcance y limitaciones

- El sistema se ejecutó en un **entorno local de desarrollo**; no se puso en producción durante las prácticas.
- El envío de correo está implementado (cola BullMQ + Nodemailer) pero **no se configuró un servicio SMTP**; las notificaciones operan dentro de la aplicación en tiempo real.
- **No incorpora tareas programadas periódicas:** las notificaciones se generan por eventos de usuario. El tipo `MANTENIMIENTO_PROXIMO` queda previsto para alertas por proximidad como mejora futura.
- El alcance se restringe a los **activos TIC**; no se integra con otros sistemas institucionales.
- Es una aplicación web; no cuenta con aplicación móvil nativa.
- Su operación requiere **PostgreSQL** y **Redis**.

---

## 17. Autoría y licencia

**Autor:** Yeico Branny Barrientos Vila — Escuela Profesional de Ingeniería de Sistemas, Universidad Nacional de San Cristóbal de Huamanga (UNSCH).
**Asesor:** Mg. Christian Lezama Cuellar.
**Entidad auspiciadora:** Municipalidad Distrital de San Juan Bautista, Ayacucho.

Proyecto desarrollado en el marco de las prácticas preprofesionales para la Municipalidad Distrital de San Juan Bautista. Uso interno / institucional.

## Primer administrador (instalación nueva)

Las semillas usan claves conocidas y no se ejecutan en producción. Tras aplicar las migraciones:

```bash
docker compose --env-file .env.prod -f docker-compose.prod.yml run --rm \
  -e ADMIN_EMAIL=correo@entidad.gob.pe -e ADMIN_NOMBRE="Nombre Apellido" \
  api node dist/scripts/crearAdministrador.js
```

Muestra una contraseña temporal una sola vez y obliga a cambiarla en el primer acceso. Sin Docker: `pnpm --filter api crear-admin:dev` con las mismas variables.
