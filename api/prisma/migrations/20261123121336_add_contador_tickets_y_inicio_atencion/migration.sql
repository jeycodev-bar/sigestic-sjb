-- AlterTable: momento en que el técnico empieza a atender (base del tiempo de atención)
ALTER TABLE "tickets" ADD COLUMN "fecha_inicio_atencion" TIMESTAMP(3);

-- CreateTable: contador de tickets por año (la numeración TIC-AAAA-NNNN se reinicia cada año)
CREATE TABLE "ticket_contador" (
    "anio" INTEGER NOT NULL,
    "ultimo" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ticket_contador_pkey" PRIMARY KEY ("anio")
);

-- Datos existentes: el inicio de atención es el primer paso a EN_PROGRESO registrado en el historial
UPDATE "tickets" t
SET "fecha_inicio_atencion" = s."fecha"
FROM (
    SELECT "ticket_id", MIN("fecha") AS "fecha"
    FROM "seguimiento_ticket"
    WHERE "estado_nuevo" = 'EN_PROGRESO'
        AND "estado_anterior" IN ('PENDIENTE', 'ASIGNADO')
    GROUP BY "ticket_id"
) s
WHERE s."ticket_id" = t."id";

-- Datos existentes: el contador de cada año continúa desde el mayor número ya emitido
INSERT INTO "ticket_contador" ("anio", "ultimo")
SELECT split_part("numero_ticket", '-', 2)::INTEGER,
    MAX(split_part("numero_ticket", '-', 3)::INTEGER)
FROM "tickets"
GROUP BY 1;

-- La secuencia global ya no se usa
DROP SEQUENCE IF EXISTS "ticket_correlativo_seq";