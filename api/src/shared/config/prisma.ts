// api/src/shared/config/prisma.ts
import 'dotenv/config';
import { PrismaClient } from '#generated/prisma/index.js';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import { env } from './env.js';

const { Pool } = pg;

// 1. Creamos un Pool de conexiones nativo de Postgres
const pool = new Pool({ connectionString: env.DATABASE_URL });

// 2. Envolvemos el Pool en el adaptador de Prisma
const adapter = new PrismaPg(pool);

// 3. Instanciamos Prisma pasándole el adaptador (cliente base de Prisma)
const prisma = new PrismaClient({
    adapter,
    // Las consultas solo se imprimen en desarrollo
    log: env.NODE_ENV === 'development' ? ['query', 'info', 'warn', 'error'] : ['warn', 'error'],
});

export default prisma;