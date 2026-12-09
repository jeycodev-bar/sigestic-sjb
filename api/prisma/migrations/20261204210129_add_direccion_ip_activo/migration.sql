/*
  Warnings:

  - A unique constraint covering the columns `[direccion_ip]` on the table `activos` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "activos" ADD COLUMN     "direccion_ip" VARCHAR(15);

-- CreateIndex
CREATE UNIQUE INDEX "activos_direccion_ip_key" ON "activos"("direccion_ip");
