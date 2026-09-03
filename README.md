# SIGETIC-SJB

**Sistema Integrado de Gestión de Soporte Técnico e Inventario TIC**
Municipalidad Distrital de San Juan Bautista

SIGETIC-SJB es una plataforma web que unifica en un solo sistema la gestión de **mesa de ayuda (Help Desk)** y el **control de inventario de bienes tecnológicos (TIC)** de la municipalidad, permitiendo trazabilidad completa entre incidencias, activos, áreas y usuarios.

---

## Tabla de contenidos

- [Características principales](#características-principales)
- [Arquitectura y stack tecnológico](#arquitectura-y-stack-tecnológico)
- [Estructura del monorepo](#estructura-del-monorepo)
- [Modelo de datos](#modelo-de-datos)
- [Requisitos previos](#requisitos-previos)
- [Instalación y puesta en marcha](#instalación-y-puesta-en-marcha)
- [Variables de entorno](#variables-de-entorno)
- [Scripts disponibles](#scripts-disponibles)
- [Roles y permisos](#roles-y-permisos)
- [Convenciones del proyecto](#convenciones-del-proyecto)
- [Licencia](#licencia)

---

## Características principales

### 🎫 Módulo Help Desk
- Registro y seguimiento de tickets de soporte técnico con numeración automática (`TIC-YYYY-NNNN`).
- Ciclo de vida de 7 estados auditables: `PENDIENTE → ASIGNADO → EN_PROGRESO → [EN_ESPERA] → RESUELTO → CERRADO`, con posibilidad de `CANCELADO` en cualquier momento.
- Priorización en 4 niveles (`BAJA`, `MEDIA`, `ALTA`, `CRITICA`), con prioridad sugerida por categoría de problema.
- Historial inmutable de seguimiento (asignaciones, cambios de estado, comentarios públicos/privados).
- Adjuntos de archivos por ticket (procesados con Multer).
- Sistema de notificaciones por correo (Nodemailer) con cola de reintentos vía job `node-cron`.
- Evaluación de satisfacción del solicitante (1 a 5) al cierre del ticket.

### 🖥️ Módulo Inventario TIC
- Registro de activos con código patrimonial único, alineado a la nomenclatura de la Contraloría General de la República.
- Estados de activo: `OPERATIVO`, `EN_MANTENIMIENTO`, `DE_BAJA`, `EN_ALMACEN`.
- Gestión de mantenimientos preventivos y correctivos, con alertas automáticas de mantenimiento próximo.
- Traslados de activos entre áreas, con actualización transaccional de ubicación.
- Vinculación directa activo ↔ ticket: se puede consultar el historial de incidencias de cualquier equipo.

### 🔗 Integración entre módulos
- Un ticket puede vincularse a un activo específico del inventario.
- Jerarquía organizacional recursiva de áreas (Gerencia → Subgerencia → Unidad), cada una con un responsable único.
- Reportes con índices compuestos optimizados para paneles de control (tickets críticos pendientes, mantenimientos programados, evaluaciones por período, etc.).

---

## Arquitectura y stack tecnológico

| Capa | Tecnología |
|---|---|
| Frontend | React + TypeScript + Vite |
| Backend | Node.js + Prisma ORM |
| Base de datos | PostgreSQL |
| Envío de correos | Nodemailer |
| Tareas programadas | node-cron |
| Carga de archivos | Multer |
| Gestor de paquetes | pnpm (workspaces) |
| Contenerización | Docker / Docker Compose |

El proyecto está organizado como un **monorepo** gestionado con `pnpm workspaces`, separando claramente la API del cliente web.

---

## Estructura del monorepo

```
SIGETIC-SJB/
├── api/                  # Backend (Node.js + Prisma + PostgreSQL)
│   └── prisma/
│       └── schema.prisma # Definición de modelos, enums e índices
├── web/                  # Frontend (React + TypeScript + Vite)
├── docker-compose.yml    # Orquestación de servicios (API, DB, web)
├── package.json          # Configuración raíz del monorepo
├── pnpm-lock.yaml
└── pnpm-workspace.yaml   # Definición de los workspaces (api, web)
```

---

## Modelo de datos

El esquema Prisma (`api/prisma/schema.prisma`) define un modelo de datos de nivel *enterprise*, con enums cerrados para todo campo de dominio (sin `String` libres en estados), índices en todas las llaves foráneas y campos de búsqueda frecuente, y relaciones explícitas entre módulos.

### Entidades principales

| Modelo | Descripción |
|---|---|
| `Area` | Jerarquía organizacional recursiva, con responsable único por área. |
| `Usuario` | Actor central del sistema (`SOLICITANTE`, `TECNICO`, `ADMINISTRADOR`). |
| `CategoriaActivo` | Clasificación del parque tecnológico. |
| `CategoriaProblema` | Clasificación de incidencias, con prioridad sugerida. |
| `Activo` | Bien patrimonial TIC, con código patrimonial único. |
| `Mantenimiento` | Intervenciones preventivas/correctivas sobre activos. |
| `Traslado` | Movimiento de activos entre áreas. |
| `Ticket` | Núcleo del Help Desk, vinculable a un activo. |
| `SeguimientoTicket` | Historial inmutable de cada ticket. |
| `AdjuntoTicket` | Archivos adjuntos por ticket. |
| `Notificacion` | Cola de notificaciones por correo con estado de envío. |
| `Evaluacion` | Calificación del solicitante al cierre del ticket. |

### Enums de dominio

`RolUsuario`, `EstadoTicket`, `Prioridad`, `TipoAccion`, `EstadoNotificacion`, `TipoNotificacion`, `EstadoActivo`, `TipoMantenimiento`, `EstadoMantenimiento`.

> 💡 Todos los campos de estado usan enums en lugar de `String` o `Boolean` libres, lo que elimina inconsistencias de datos en producción (por ejemplo, `EstadoNotificacion` reemplaza a un simple `enviado: Boolean`, permitiendo distinguir "pendiente" de "falló el envío").

---

## Requisitos previos

- [Node.js](https://nodejs.org/) (v18 o superior recomendado)
- [pnpm](https://pnpm.io/)
- [Docker](https://www.docker.com/) y Docker Compose
- Una instancia de PostgreSQL (provista vía Docker Compose)

---

## Instalación y puesta en marcha

1. **Clonar el repositorio**
   ```bash
   git clone https://github.com/jeycodev-bar/sigetic-sjb.git
   cd SIGETIC-SJB
   ```

2. **Instalar dependencias del monorepo**
   ```bash
   pnpm install
   ```

3. **Levantar los servicios con Docker Compose** (base de datos, API, etc.)
   ```bash
   docker compose up -d
   ```

4. **Configurar variables de entorno**

   Crear un archivo `.env` dentro de `api/` (ver sección [Variables de entorno](#variables-de-entorno)).

5. **Ejecutar migraciones de Prisma**
   ```bash
   cd api
   pnpm prisma migrate dev
   ```

6. **Generar el cliente de Prisma**
   ```bash
   pnpm prisma generate
   ```

7. **Iniciar el backend**
   ```bash
   pnpm --filter api dev
   ```

8. **Iniciar el frontend**
   ```bash
   pnpm --filter web dev
   ```

---

## Variables de entorno

Ejemplo de configuración esperada en `api/.env`:

```env
DATABASE_URL="postgresql://usuario:password@localhost:5432/sigetic_sjb"
PORT=3000
JWT_SECRET="clave-secreta"

# Configuración de correo (Nodemailer)
SMTP_HOST=
SMTP_PORT=
SMTP_USER=
SMTP_PASS=
```

> Ajustar según la configuración real del proyecto (revisar `docker-compose.yml` para los valores de conexión a la base de datos).

---

## Scripts disponibles

Desde la raíz del monorepo (vía `pnpm-workspace.yaml`):

| Comando | Descripción |
|---|---|
| `pnpm install` | Instala dependencias de todos los workspaces (`api`, `web`). |
| `pnpm --filter api <script>` | Ejecuta un script del workspace `api`. |
| `pnpm --filter web <script>` | Ejecuta un script del workspace `web`. |
| `pnpm --filter web dev` | Levanta el frontend en modo desarrollo (Vite + HMR). |
| `pnpm --filter web build` | Genera el build de producción del frontend. |
| `pnpm --filter api prisma studio` | Abre Prisma Studio para explorar la base de datos. |

---

## Roles y permisos

| Rol | Descripción |
|---|---|
| `SOLICITANTE` | Cualquier oficina municipal: crea tickets, consulta su estado, evalúa la atención recibida. |
| `TECNICO` | Personal TIC: gestiona tickets asignados, registra mantenimientos y traslados de inventario. |
| `ADMINISTRADOR` | Jefe TIC: acceso total al sistema, generación de reportes y configuración general. |

---

## Convenciones del proyecto

- **Base de datos:** nomenclatura `snake_case`, todas las tablas mapeadas explícitamente con `@@map`.
- **Identificadores:** UUID como llave primaria en todos los modelos.
- **Integridad referencial:** políticas `onDelete` explícitas (`Restrict`, `Cascade`, `SetNull`) según la criticidad de cada relación.
- **Auditoría:** campos `fecha_creacion` y `fecha_actualizacion` en todas las entidades relevantes.
- **Índices:** presentes en todas las llaves foráneas y en los campos de filtrado más frecuente (estado, prioridad, fecha), incluyendo índices compuestos para consultas de reportes.

---

## Licencia

Proyecto desarrollado para la Municipalidad Distrital de San Juan Bautista. Uso interno / institucional.