// api/prisma.config.ts
import "dotenv/config";
import { defineConfig, env } from "prisma/config"; // Importamos 'env' de Prisma

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx --conditions=development prisma/seed.ts"  //Luego ejecuta en SIGETIC-SJB/api/ pnpm exec prisma db seed
  },
  datasource: {
    url: env("DATABASE_URL"), // Usamos la función nativa en lugar de process.env
  },
});