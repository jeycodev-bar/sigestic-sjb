-- Catálogo base de categorías: las migraciones son su única fuente.
-- Completa la categoría que faltaba. Si ya existe, no se modifica.
INSERT INTO "categorias_problema" ("id", "nombre", "descripcion", "prioridad_sugerida", "activo", "fecha_actualizacion")
VALUES (gen_random_uuid(), 'Correo electrónico', 'Problemas de acceso y funcionamiento del correo.', 'MEDIA', true, CURRENT_TIMESTAMP)
ON CONFLICT ("nombre") DO NOTHING;

-- Restituye las descripciones originales del proyecto solo donde sigue intacto
-- el texto provisional de la migración anterior (respeta cambios del administrador).
UPDATE "categorias_problema" SET "descripcion" = 'Fallos físicos de computadoras y componentes.'
WHERE "nombre" = 'Hardware' AND "descripcion" = 'Fallas en equipos de cómputo y sus componentes.';
UPDATE "categorias_problema" SET "descripcion" = 'Errores de programas y sistemas operativos.'
WHERE "nombre" = 'Software y sistema operativo' AND "descripcion" = 'Instalación y fallas de programas y del sistema operativo.';
UPDATE "categorias_problema" SET "descripcion" = 'Incidencias en aplicaciones y sistemas municipales.'
WHERE "nombre" = 'Sistemas y aplicaciones institucionales' AND "descripcion" = 'Sistemas administrativos y aplicaciones de la Municipalidad.';
UPDATE "categorias_problema" SET "descripcion" = 'Problemas de conexión y acceso a la red institucional.'
WHERE "nombre" = 'Red y conectividad' AND "descripcion" = 'Red local, Internet y conexiones.';
UPDATE "categorias_problema" SET "descripcion" = 'Incidencias de impresión y digitalización.'
WHERE "nombre" = 'Impresoras y escáneres' AND "descripcion" = 'Impresión y digitalización.';
UPDATE "categorias_problema" SET "descripcion" = 'Teclados, mouse, monitores y otros periféricos.'
WHERE "nombre" = 'Periféricos y accesorios' AND "descripcion" = 'Teclados, mouse, monitores y otros periféricos.';
UPDATE "categorias_problema" SET "descripcion" = 'Altas, bloqueos, accesos y permisos.'
WHERE "nombre" = 'Cuentas y permisos de usuario' AND "descripcion" = 'Altas, bloqueos, accesos y permisos.';
