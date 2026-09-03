// api/src/config/prisma.ts
import 'dotenv/config';
import { PrismaClient } from '../generated/prisma/index.js';
import { PrismaPg } from '@prisma/adapter-pg';
import pg from 'pg';
import { env } from './env.js';

// import { getPaginationParams, buildPaginatedResponse } from '../utils/pagination.util.js'

const { Pool } = pg;

// 1. Creamos un Pool de conexiones nativo de Postgres
const pool = new Pool({ connectionString: env.DATABASE_URL });

// 2. Envolvemos el Pool en el adaptador de Prisma
const adapter = new PrismaPg(pool);

// 3. Instanciamos Prisma pasándole el adaptador (Instanciamos el cliente BASE de Prisma)
const prisma = new PrismaClient({
    adapter,
    log: ['query', 'info', 'warn', 'error'],
});



// // 4. Extendemos el cliente para agregar el método .paginate() a todos los modelos
// const prisma = prismaBase.$extends({
//     model: {
//         $allModels: {
//             async paginate<T, A>(
//                 this: T,
//                 args?: Prisma.Exact<A, Prisma.Args<T, 'findMany'>>,
//                 options?: { page?: number; limit?: number }
//             ) {
//                 const { skip, take, page, limit } = getPaginationParams(
//                     options?.page,
//                     options?.limit
//                 );

//                 // Forzamos el contexto general, ya que $allModels es agnóstico al modelo exacto
//                 const context = this as any;

//                 // SOLUCIÓN:
//                 // Aislamos el casting para garantizar a TypeScript que en tiempo de ejecución 
//                 // esto SIEMPRE será un objeto. Usamos Record<string, any> para poder inyectar
//                 // propiedades arbitrarias (skip, take) y leer propiedades (where) sin romper TS.
//                 const queryArgs = (args ?? {}) as Record<string, any>;

//                 const [data, total] = await Promise.all([
//                     context.findMany({ ...queryArgs, skip, take }),
//                     context.count({ where: queryArgs.where }), // count no soporta (y no necesita) include, select, etc.
//                 ]);

//                 return buildPaginatedResponse(data, total, page, limit);
//             },
//         },
//     },
// });

// // (Opcional) Exportamos el tipo del cliente extendido por si necesitas inyectarlo
// export type ExtendedPrismaClient = typeof prisma;

// Exportamos el cliente ya extendido

export default prisma;