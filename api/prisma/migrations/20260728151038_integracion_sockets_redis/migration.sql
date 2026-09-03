/*
  Warnings:

  - You are about to drop the column `asunto` on the `notificaciones` table. All the data in the column will be lost.
  - You are about to drop the column `cuerpo` on the `notificaciones` table. All the data in the column will be lost.
  - You are about to drop the column `estado` on the `notificaciones` table. All the data in the column will be lost.
  - Added the required column `mensaje` to the `notificaciones` table without a default value. This is not possible if the table is not empty.
  - Added the required column `titulo` to the `notificaciones` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "notificaciones_destinatario_id_idx";

-- DropIndex
DROP INDEX "notificaciones_estado_fecha_creacion_idx";

-- DropIndex
DROP INDEX "notificaciones_estado_idx";

-- AlterTable
ALTER TABLE "notificaciones" DROP COLUMN "asunto",
DROP COLUMN "cuerpo",
DROP COLUMN "estado",
ADD COLUMN     "enviar_email" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "estado_email" "estado_notificacion" NOT NULL DEFAULT 'PENDIENTE',
ADD COLUMN     "fecha_lectura" TIMESTAMP(3),
ADD COLUMN     "leida" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "mensaje" TEXT NOT NULL,
ADD COLUMN     "titulo" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "notificaciones_destinatario_id_leida_idx" ON "notificaciones"("destinatario_id", "leida");
