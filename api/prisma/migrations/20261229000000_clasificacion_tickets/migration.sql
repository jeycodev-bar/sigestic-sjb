-- Migración aditiva: clasificación de tickets (PR 3.1).
-- Los tickets existentes quedan como INCIDENTE recibidos por WEB, sin impacto ni urgencia.
CREATE TYPE "tipo_ticket" AS ENUM ('INCIDENTE', 'SOLICITUD');
CREATE TYPE "impacto" AS ENUM ('ALTO', 'MEDIO', 'BAJO');
CREATE TYPE "urgencia" AS ENUM ('ALTA', 'MEDIA', 'BAJA');
CREATE TYPE "canal_ticket" AS ENUM ('WEB', 'TELEFONO', 'PRESENCIAL');

ALTER TYPE "tipo_accion" ADD VALUE 'CAMBIO_PRIORIDAD';

ALTER TABLE "tickets"
    ADD COLUMN "tipo" "tipo_ticket" NOT NULL DEFAULT 'INCIDENTE',
    ADD COLUMN "impacto" "impacto",
    ADD COLUMN "urgencia" "urgencia",
    ADD COLUMN "canal" "canal_ticket" NOT NULL DEFAULT 'WEB',
    ADD COLUMN "registrado_por_id" UUID;

CREATE INDEX "tickets_registrado_por_id_idx" ON "tickets"("registrado_por_id");
CREATE INDEX "tickets_tipo_idx" ON "tickets"("tipo");

ALTER TABLE "tickets" ADD CONSTRAINT "tickets_registrado_por_id_fkey"
    FOREIGN KEY ("registrado_por_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;
