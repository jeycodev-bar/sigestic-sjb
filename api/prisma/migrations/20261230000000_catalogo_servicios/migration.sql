-- Migración aditiva: catálogo de servicios (PR 3.2).
CREATE TABLE "servicios" (
    "id" UUID NOT NULL,
    "nombre" TEXT NOT NULL,
    "descripcion" TEXT,
    "categoria_id" UUID NOT NULL,
    "prioridad" "prioridad" NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "fecha_creacion" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "fecha_actualizacion" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "servicios_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "servicios_nombre_key" ON "servicios"("nombre");
CREATE INDEX "servicios_categoria_id_idx" ON "servicios"("categoria_id");
ALTER TABLE "servicios" ADD CONSTRAINT "servicios_categoria_id_fkey"
    FOREIGN KEY ("categoria_id") REFERENCES "categorias_problema"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "tickets" ADD COLUMN "servicio_id" UUID;
CREATE INDEX "tickets_servicio_id_idx" ON "tickets"("servicio_id");
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_servicio_id_fkey"
    FOREIGN KEY ("servicio_id") REFERENCES "servicios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Lista inicial PROPUESTA (las prioridades no son valores oficiales).
-- Se carga una sola vez: lo que el administrador cambie después se respeta.
-- Las categorías solo se crean si todavía no existen.
INSERT INTO "categorias_problema" ("id", "nombre", "descripcion", "prioridad_sugerida", "activo", "fecha_actualizacion")
VALUES
    (gen_random_uuid(), 'Hardware', 'Fallas en equipos de cómputo y sus componentes.', 'ALTA', true, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Software y sistema operativo', 'Instalación y fallas de programas y del sistema operativo.', 'MEDIA', true, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Sistemas y aplicaciones institucionales', 'Sistemas administrativos y aplicaciones de la Municipalidad.', 'ALTA', true, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Red y conectividad', 'Red local, Internet y conexiones.', 'ALTA', true, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Impresoras y escáneres', 'Impresión y digitalización.', 'MEDIA', true, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Periféricos y accesorios', 'Teclados, mouse, monitores y otros periféricos.', 'BAJA', true, CURRENT_TIMESTAMP),
    (gen_random_uuid(), 'Cuentas y permisos de usuario', 'Altas, bloqueos, accesos y permisos.', 'MEDIA', true, CURRENT_TIMESTAMP)
ON CONFLICT ("nombre") DO NOTHING;

INSERT INTO "servicios" ("id", "nombre", "categoria_id", "prioridad", "fecha_actualizacion")
SELECT gen_random_uuid(), s.nombre, c."id", s.prioridad::"prioridad", CURRENT_TIMESTAMP
FROM (VALUES
    ('Mantenimiento preventivo de equipos de cómputo', 'Hardware', 'MEDIA'),
    ('Reparación de equipos de cómputo', 'Hardware', 'ALTA'),
    ('Instalación y configuración de software', 'Software y sistema operativo', 'MEDIA'),
    ('Soporte a sistemas y aplicaciones institucionales', 'Sistemas y aplicaciones institucionales', 'ALTA'),
    ('Desarrollo o mejora de sistemas informáticos', 'Sistemas y aplicaciones institucionales', 'MEDIA'),
    ('Administración y recuperación de bases de datos', 'Sistemas y aplicaciones institucionales', 'ALTA'),
    ('Respaldo y recuperación de información', 'Software y sistema operativo', 'ALTA'),
    ('Soporte y configuración de red e Internet', 'Red y conectividad', 'ALTA'),
    ('Instalación y configuración de impresoras y escáneres', 'Impresoras y escáneres', 'MEDIA'),
    ('Configuración y soporte de periféricos', 'Periféricos y accesorios', 'BAJA'),
    ('Creación y modificación de cuentas y permisos', 'Cuentas y permisos de usuario', 'MEDIA'),
    ('Actualización del portal institucional y transparencia', 'Sistemas y aplicaciones institucionales', 'MEDIA')
) AS s(nombre, categoria, prioridad)
JOIN "categorias_problema" c ON c."nombre" = s.categoria;
