-- Migración aditiva: calendario laboral y relojes SLA (PR 3.4).
CREATE TYPE "metrica_sla" AS ENUM ('RESPUESTA', 'RESOLUCION');

CREATE TABLE "franjas_laborales" (
    "id" UUID NOT NULL, "dia_semana" INTEGER NOT NULL, "inicio_min" INTEGER NOT NULL, "fin_min" INTEGER NOT NULL,
    CONSTRAINT "franjas_laborales_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "feriados" (
    "id" UUID NOT NULL, "fecha" DATE NOT NULL, "nombre" TEXT NOT NULL,
    CONSTRAINT "feriados_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "feriados_fecha_key" ON "feriados"("fecha");
CREATE TABLE "objetivos_sla" (
    "id" UUID NOT NULL, "tipo" "tipo_ticket" NOT NULL, "prioridad" "prioridad" NOT NULL,
    "min_respuesta" INTEGER NOT NULL, "min_resolucion" INTEGER NOT NULL,
    CONSTRAINT "objetivos_sla_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "objetivos_sla_tipo_prioridad_key" ON "objetivos_sla"("tipo", "prioridad");
CREATE TABLE "sla_tickets" (
    "id" UUID NOT NULL, "ticket_id" UUID NOT NULL, "metrica" "metrica_sla" NOT NULL,
    "tipo" "tipo_ticket" NOT NULL, "prioridad" "prioridad" NOT NULL, "objetivo_min" INTEGER NOT NULL,
    "consumido_seg" INTEGER NOT NULL DEFAULT 0, "corriendo_desde" TIMESTAMP(3), "vence_en" TIMESTAMP(3),
    "detenido_en" TIMESTAMP(3), "anulado_en" TIMESTAMP(3),
    CONSTRAINT "sla_tickets_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "sla_tickets_ticket_id_metrica_key" ON "sla_tickets"("ticket_id", "metrica");
CREATE INDEX "sla_tickets_vence_en_idx" ON "sla_tickets"("vence_en");
ALTER TABLE "sla_tickets" ADD CONSTRAINT "sla_tickets_ticket_id_fkey"
    FOREIGN KEY ("ticket_id") REFERENCES "tickets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Datos iniciales, editables desde la web. Se cargan una sola vez.
-- Horario oficial: lunes a viernes, 07:45-13:00 y 15:00-17:45
INSERT INTO "franjas_laborales" ("id", "dia_semana", "inicio_min", "fin_min")
SELECT gen_random_uuid(), d, f.inicio, f.fin
FROM generate_series(1, 5) AS d, (VALUES (465, 780), (900, 1065)) AS f(inicio, fin);

-- Feriados nacionales 2027 (los regionales y locales, cuando exista norma)
INSERT INTO "feriados" ("id", "fecha", "nombre") VALUES
    (gen_random_uuid(), '2027-01-01', 'Año Nuevo'),
    (gen_random_uuid(), '2027-03-25', 'Jueves Santo'),
    (gen_random_uuid(), '2027-03-26', 'Viernes Santo'),
    (gen_random_uuid(), '2027-05-01', 'Día del Trabajo'),
    (gen_random_uuid(), '2027-06-07', 'Batalla de Arica y Día de la Bandera'),
    (gen_random_uuid(), '2027-06-29', 'San Pedro y San Pablo'),
    (gen_random_uuid(), '2027-07-23', 'Día de la Fuerza Aérea del Perú'),
    (gen_random_uuid(), '2027-07-28', 'Fiestas Patrias'),
    (gen_random_uuid(), '2027-07-29', 'Fiestas Patrias'),
    (gen_random_uuid(), '2027-08-06', 'Batalla de Junín'),
    (gen_random_uuid(), '2027-08-30', 'Santa Rosa de Lima'),
    (gen_random_uuid(), '2027-10-08', 'Combate de Angamos'),
    (gen_random_uuid(), '2027-11-01', 'Todos los Santos'),
    (gen_random_uuid(), '2027-12-08', 'Inmaculada Concepción'),
    (gen_random_uuid(), '2027-12-09', 'Batalla de Ayacucho'),
    (gen_random_uuid(), '2027-12-25', 'Navidad');

-- Objetivos en minutos hábiles (valores aprobados como provisionales)
INSERT INTO "objetivos_sla" ("id", "tipo", "prioridad", "min_respuesta", "min_resolucion") VALUES
    (gen_random_uuid(), 'INCIDENTE', 'CRITICA', 30, 240),
    (gen_random_uuid(), 'INCIDENTE', 'ALTA', 60, 480),
    (gen_random_uuid(), 'INCIDENTE', 'MEDIA', 240, 1440),
    (gen_random_uuid(), 'INCIDENTE', 'BAJA', 480, 2400),
    (gen_random_uuid(), 'SOLICITUD', 'CRITICA', 480, 2400),
    (gen_random_uuid(), 'SOLICITUD', 'ALTA', 480, 2400),
    (gen_random_uuid(), 'SOLICITUD', 'MEDIA', 480, 2400),
    (gen_random_uuid(), 'SOLICITUD', 'BAJA', 480, 2400);
