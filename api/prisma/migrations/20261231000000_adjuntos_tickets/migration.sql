-- Migración aditiva: adjuntos de tickets (PR 3.3b).
ALTER TYPE "tipo_accion" ADD VALUE 'ADJUNTO';

ALTER TABLE "adjuntos_ticket"
    ADD COLUMN "subido_por_id" UUID,
    ADD COLUMN "seguimiento_id" UUID,
    ADD COLUMN "es_publico" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "sha256" TEXT,
    ADD COLUMN "retirado_en" TIMESTAMP(3),
    ADD COLUMN "retirado_por_id" UUID;

ALTER TABLE "adjuntos_ticket" ADD CONSTRAINT "adjuntos_ticket_subido_por_id_fkey"
    FOREIGN KEY ("subido_por_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "adjuntos_ticket" ADD CONSTRAINT "adjuntos_ticket_retirado_por_id_fkey"
    FOREIGN KEY ("retirado_por_id") REFERENCES "usuarios"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "adjuntos_ticket" ADD CONSTRAINT "adjuntos_ticket_seguimiento_id_fkey"
    FOREIGN KEY ("seguimiento_id") REFERENCES "seguimiento_ticket"("id") ON DELETE SET NULL ON UPDATE CASCADE;
