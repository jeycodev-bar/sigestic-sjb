-- Migración aditiva: cambio obligatorio de contraseña y cierre de sesiones anteriores.
-- Las cuentas existentes no se ven afectadas.
ALTER TABLE "usuarios"
    ADD COLUMN "debe_cambiar_password" BOOLEAN NOT NULL DEFAULT false,
    ADD COLUMN "version_sesion" INTEGER NOT NULL DEFAULT 0;
