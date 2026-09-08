/*
  Warnings:

  - Added the required column `programado_por_id` to the `mantenimientos` table without a default value. This is not possible if the table is not empty.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "tipo_notificacion" ADD VALUE 'MANTENIMIENTO_ASIGNADO';
ALTER TYPE "tipo_notificacion" ADD VALUE 'MANTENIMIENTO_COMPLETADO';

-- AlterTable
ALTER TABLE "mantenimientos" ADD COLUMN     "programado_por_id" UUID NOT NULL;

-- AlterTable
ALTER TABLE "notificaciones" ADD COLUMN     "mantenimiento_id" UUID,
ALTER COLUMN "ticket_id" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "mantenimientos_programado_por_id_idx" ON "mantenimientos"("programado_por_id");

-- CreateIndex
CREATE INDEX "notificaciones_mantenimiento_id_idx" ON "notificaciones"("mantenimiento_id");

-- AddForeignKey
ALTER TABLE "mantenimientos" ADD CONSTRAINT "mantenimientos_programado_por_id_fkey" FOREIGN KEY ("programado_por_id") REFERENCES "usuarios"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notificaciones" ADD CONSTRAINT "notificaciones_mantenimiento_id_fkey" FOREIGN KEY ("mantenimiento_id") REFERENCES "mantenimientos"("id") ON DELETE CASCADE ON UPDATE CASCADE;
