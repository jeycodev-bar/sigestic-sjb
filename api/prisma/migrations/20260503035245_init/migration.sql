-- CreateEnum
CREATE TYPE "rol_usuario" AS ENUM ('SOLICITANTE', 'TECNICO', 'ADMINISTRADOR');

-- CreateEnum
CREATE TYPE "estado_ticket" AS ENUM ('PENDIENTE', 'ASIGNADO', 'EN_PROGRESO', 'EN_ESPERA', 'RESUELTO', 'CERRADO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "prioridad" AS ENUM ('BAJA', 'MEDIA', 'ALTA', 'CRITICA');

-- CreateEnum
CREATE TYPE "tipo_accion" AS ENUM ('CREACION', 'ASIGNACION', 'CAMBIO_ESTADO', 'COMENTARIO', 'RESOLUCION', 'EVALUACION');

-- CreateEnum
CREATE TYPE "estado_notificacion" AS ENUM ('PENDIENTE', 'ENVIADO', 'FALLIDO');

-- CreateEnum
CREATE TYPE "tipo_notificacion" AS ENUM ('CREACION_TICKET', 'ASIGNACION_TICKET', 'CAMBIO_ESTADO', 'COMENTARIO_PUBLICO', 'RESOLUCION_TICKET', 'CIERRE_TICKET', 'MANTENIMIENTO_PROXIMO');

-- CreateEnum
CREATE TYPE "estado_activo" AS ENUM ('OPERATIVO', 'EN_MANTENIMIENTO', 'DE_BAJA', 'EN_ALMACEN');

-- CreateEnum
CREATE TYPE "tipo_mantenimiento" AS ENUM ('PREVENTIVO', 'CORRECTIVO');

-- CreateEnum
CREATE TYPE "estado_mantenimiento" AS ENUM ('PROGRAMADO', 'EN_EJECUCION', 'FINALIZADO', 'CANCELADO');

-- CreateTable
CREATE TABLE "areas" (
    "id" UUID NOT NULL,
    "nombre" TEXT NOT NULL,
    "codigo" TEXT,
    "descripcion" TEXT,
    "ubicacion" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "area_padre_id" UUID,
    "responsable_id" UUID,
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_actualizacion" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "areas_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "usuarios" (
    "id" UUID NOT NULL,
    "nombre" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "rol" "rol_usuario" NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "area_id" UUID,
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_actualizacion" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "usuarios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categorias_activo" (
    "id" UUID NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_actualizacion" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "categorias_activo_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categorias_problema" (
    "id" UUID NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT,
    "prioridad_sugerida" "prioridad",
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_actualizacion" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "categorias_problema_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "activos" (
    "id" UUID NOT NULL,
    "nombre" TEXT,
    "codigo_patrimonial" TEXT NOT NULL,
    "marca" TEXT NOT NULL,
    "modelo" TEXT NOT NULL,
    "numero_serie" TEXT,
    "estado" "estado_activo" NOT NULL DEFAULT 'OPERATIVO',
    "fecha_adquisicion" TIMESTAMP(3),
    "valor_compra" DECIMAL(10,2),
    "observaciones" TEXT,
    "categoria_id" UUID NOT NULL,
    "area_id" UUID NOT NULL,
    "usuario_asignado_id" UUID,
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_actualizacion" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "activos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mantenimientos" (
    "id" UUID NOT NULL,
    "tipo" "tipo_mantenimiento" NOT NULL,
    "descripcion" TEXT NOT NULL,
    "fecha_programada" TIMESTAMP(3) NOT NULL,
    "fecha_realizada" TIMESTAMP(3),
    "estado" "estado_mantenimiento" NOT NULL DEFAULT 'PROGRAMADO',
    "observaciones" TEXT,
    "activo_id" UUID NOT NULL,
    "tecnico_id" UUID NOT NULL,
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_actualizacion" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mantenimientos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "traslados" (
    "id" UUID NOT NULL,
    "fecha_traslado" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "motivo" TEXT NOT NULL,
    "activo_id" UUID NOT NULL,
    "origen_area_id" UUID NOT NULL,
    "destino_area_id" UUID NOT NULL,
    "usuario_autoriza_id" UUID NOT NULL,
    "fecha_actualizacion" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "traslados_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tickets" (
    "id" UUID NOT NULL,
    "numero_ticket" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "descripcion" TEXT NOT NULL,
    "prioridad" "prioridad" NOT NULL,
    "estado" "estado_ticket" NOT NULL DEFAULT 'PENDIENTE',
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_actualizacion" TIMESTAMP(3) NOT NULL,
    "fecha_asignacion" TIMESTAMP(3),
    "fecha_resolucion" TIMESTAMP(3),
    "tiempo_atencion_min" INTEGER,
    "solucion_aplicada" TEXT,
    "solicitante_id" UUID NOT NULL,
    "tecnico_id" UUID,
    "activo_id" UUID,
    "categoria_id" UUID NOT NULL,
    "area_id" UUID NOT NULL,

    CONSTRAINT "tickets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seguimiento_ticket" (
    "id" UUID NOT NULL,
    "tipo_accion" "tipo_accion" NOT NULL,
    "comentario" TEXT,
    "estado_anterior" "estado_ticket",
    "estado_nuevo" "estado_ticket",
    "es_publico" BOOLEAN NOT NULL DEFAULT false,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ticket_id" UUID NOT NULL,
    "usuario_id" UUID NOT NULL,

    CONSTRAINT "seguimiento_ticket_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "adjuntos_ticket" (
    "id" UUID NOT NULL,
    "nombre_archivo" TEXT NOT NULL,
    "ruta" TEXT NOT NULL,
    "tipo_mime" TEXT NOT NULL,
    "tamanio_bytes" INTEGER NOT NULL,
    "fecha_subida" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ticket_id" UUID NOT NULL,

    CONSTRAINT "adjuntos_ticket_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notificaciones" (
    "id" UUID NOT NULL,
    "tipo" "tipo_notificacion" NOT NULL,
    "asunto" TEXT NOT NULL,
    "cuerpo" TEXT NOT NULL,
    "estado" "estado_notificacion" NOT NULL DEFAULT 'PENDIENTE',
    "error_mensaje" TEXT,
    "fecha_envio" TIMESTAMP(3),
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ticket_id" UUID NOT NULL,
    "destinatario_id" UUID NOT NULL,

    CONSTRAINT "notificaciones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "evaluaciones" (
    "id" UUID NOT NULL,
    "calificacion" SMALLINT NOT NULL,
    "comentario" TEXT,
    "fecha" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ticket_id" UUID NOT NULL,
    "solicitante_id" UUID NOT NULL,

    CONSTRAINT "evaluaciones_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "areas_nombre_key" ON "areas"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "areas_codigo_key" ON "areas"("codigo");

-- CreateIndex
CREATE UNIQUE INDEX "areas_responsable_id_key" ON "areas"("responsable_id");

-- CreateIndex
CREATE INDEX "areas_area_padre_id_idx" ON "areas"("area_padre_id");

-- CreateIndex
CREATE UNIQUE INDEX "usuarios_email_key" ON "usuarios"("email");

-- CreateIndex
CREATE INDEX "usuarios_area_id_idx" ON "usuarios"("area_id");

-- CreateIndex
CREATE INDEX "usuarios_email_idx" ON "usuarios"("email");

-- CreateIndex
CREATE INDEX "usuarios_rol_idx" ON "usuarios"("rol");

-- CreateIndex
CREATE UNIQUE INDEX "categorias_activo_nombre_key" ON "categorias_activo"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "categorias_problema_nombre_key" ON "categorias_problema"("nombre");

-- CreateIndex
CREATE UNIQUE INDEX "activos_codigo_patrimonial_key" ON "activos"("codigo_patrimonial");

-- CreateIndex
CREATE UNIQUE INDEX "activos_numero_serie_key" ON "activos"("numero_serie");

-- CreateIndex
CREATE INDEX "activos_categoria_id_idx" ON "activos"("categoria_id");

-- CreateIndex
CREATE INDEX "activos_area_id_idx" ON "activos"("area_id");

-- CreateIndex
CREATE INDEX "activos_usuario_asignado_id_idx" ON "activos"("usuario_asignado_id");

-- CreateIndex
CREATE INDEX "activos_estado_idx" ON "activos"("estado");

-- CreateIndex
CREATE INDEX "mantenimientos_activo_id_idx" ON "mantenimientos"("activo_id");

-- CreateIndex
CREATE INDEX "mantenimientos_tecnico_id_idx" ON "mantenimientos"("tecnico_id");

-- CreateIndex
CREATE INDEX "mantenimientos_estado_fecha_programada_idx" ON "mantenimientos"("estado", "fecha_programada");

-- CreateIndex
CREATE INDEX "traslados_activo_id_idx" ON "traslados"("activo_id");

-- CreateIndex
CREATE INDEX "traslados_origen_area_id_idx" ON "traslados"("origen_area_id");

-- CreateIndex
CREATE INDEX "traslados_destino_area_id_idx" ON "traslados"("destino_area_id");

-- CreateIndex
CREATE INDEX "traslados_fecha_traslado_idx" ON "traslados"("fecha_traslado");

-- CreateIndex
CREATE UNIQUE INDEX "tickets_numero_ticket_key" ON "tickets"("numero_ticket");

-- CreateIndex
CREATE INDEX "tickets_solicitante_id_idx" ON "tickets"("solicitante_id");

-- CreateIndex
CREATE INDEX "tickets_tecnico_id_idx" ON "tickets"("tecnico_id");

-- CreateIndex
CREATE INDEX "tickets_activo_id_idx" ON "tickets"("activo_id");

-- CreateIndex
CREATE INDEX "tickets_categoria_id_idx" ON "tickets"("categoria_id");

-- CreateIndex
CREATE INDEX "tickets_area_id_idx" ON "tickets"("area_id");

-- CreateIndex
CREATE INDEX "tickets_estado_idx" ON "tickets"("estado");

-- CreateIndex
CREATE INDEX "tickets_prioridad_idx" ON "tickets"("prioridad");

-- CreateIndex
CREATE INDEX "tickets_estado_prioridad_idx" ON "tickets"("estado", "prioridad");

-- CreateIndex
CREATE INDEX "tickets_fecha_creacion_idx" ON "tickets"("fecha_creacion");

-- CreateIndex
CREATE INDEX "seguimiento_ticket_ticket_id_idx" ON "seguimiento_ticket"("ticket_id");

-- CreateIndex
CREATE INDEX "seguimiento_ticket_usuario_id_idx" ON "seguimiento_ticket"("usuario_id");

-- CreateIndex
CREATE INDEX "seguimiento_ticket_ticket_id_es_publico_idx" ON "seguimiento_ticket"("ticket_id", "es_publico");

-- CreateIndex
CREATE INDEX "adjuntos_ticket_ticket_id_idx" ON "adjuntos_ticket"("ticket_id");

-- CreateIndex
CREATE INDEX "notificaciones_ticket_id_idx" ON "notificaciones"("ticket_id");

-- CreateIndex
CREATE INDEX "notificaciones_destinatario_id_idx" ON "notificaciones"("destinatario_id");

-- CreateIndex
CREATE INDEX "notificaciones_estado_idx" ON "notificaciones"("estado");

-- CreateIndex
CREATE INDEX "notificaciones_estado_fecha_creacion_idx" ON "notificaciones"("estado", "fecha_creacion");

-- CreateIndex
CREATE UNIQUE INDEX "evaluaciones_ticket_id_key" ON "evaluaciones"("ticket_id");

-- CreateIndex
CREATE INDEX "evaluaciones_solicitante_id_idx" ON "evaluaciones"("solicitante_id");

-- CreateIndex
CREATE INDEX "evaluaciones_calificacion_idx" ON "evaluaciones"("calificacion");

-- AddForeignKey
ALTER TABLE "areas" ADD CONSTRAINT "areas_area_padre_id_fkey" FOREIGN KEY ("area_padre_id") REFERENCES "areas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "areas" ADD CONSTRAINT "areas_responsable_id_fkey" FOREIGN KEY ("responsable_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "usuarios" ADD CONSTRAINT "usuarios_area_id_fkey" FOREIGN KEY ("area_id") REFERENCES "areas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activos" ADD CONSTRAINT "activos_categoria_id_fkey" FOREIGN KEY ("categoria_id") REFERENCES "categorias_activo"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activos" ADD CONSTRAINT "activos_area_id_fkey" FOREIGN KEY ("area_id") REFERENCES "areas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "activos" ADD CONSTRAINT "activos_usuario_asignado_id_fkey" FOREIGN KEY ("usuario_asignado_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mantenimientos" ADD CONSTRAINT "mantenimientos_activo_id_fkey" FOREIGN KEY ("activo_id") REFERENCES "activos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mantenimientos" ADD CONSTRAINT "mantenimientos_tecnico_id_fkey" FOREIGN KEY ("tecnico_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "traslados" ADD CONSTRAINT "traslados_activo_id_fkey" FOREIGN KEY ("activo_id") REFERENCES "activos"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "traslados" ADD CONSTRAINT "traslados_origen_area_id_fkey" FOREIGN KEY ("origen_area_id") REFERENCES "areas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "traslados" ADD CONSTRAINT "traslados_destino_area_id_fkey" FOREIGN KEY ("destino_area_id") REFERENCES "areas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "traslados" ADD CONSTRAINT "traslados_usuario_autoriza_id_fkey" FOREIGN KEY ("usuario_autoriza_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_solicitante_id_fkey" FOREIGN KEY ("solicitante_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_tecnico_id_fkey" FOREIGN KEY ("tecnico_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_activo_id_fkey" FOREIGN KEY ("activo_id") REFERENCES "activos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_categoria_id_fkey" FOREIGN KEY ("categoria_id") REFERENCES "categorias_problema"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_area_id_fkey" FOREIGN KEY ("area_id") REFERENCES "areas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seguimiento_ticket" ADD CONSTRAINT "seguimiento_ticket_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "tickets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seguimiento_ticket" ADD CONSTRAINT "seguimiento_ticket_usuario_id_fkey" FOREIGN KEY ("usuario_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "adjuntos_ticket" ADD CONSTRAINT "adjuntos_ticket_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "tickets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notificaciones" ADD CONSTRAINT "notificaciones_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "tickets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notificaciones" ADD CONSTRAINT "notificaciones_destinatario_id_fkey" FOREIGN KEY ("destinatario_id") REFERENCES "usuarios"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evaluaciones" ADD CONSTRAINT "evaluaciones_ticket_id_fkey" FOREIGN KEY ("ticket_id") REFERENCES "tickets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evaluaciones" ADD CONSTRAINT "evaluaciones_solicitante_id_fkey" FOREIGN KEY ("solicitante_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
