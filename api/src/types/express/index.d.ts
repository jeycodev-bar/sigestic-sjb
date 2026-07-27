// api/src/types/express/index.d.ts
import type { RolUsuario } from '../../generated/prisma/index.js';

declare global {
    namespace Express {
        interface Request {
            usuario?: {
                id: string;
                nombre: string;   // ← agregar
                rol: RolUsuario;
                area_id?: string | null;
            };

            // Datos validados por Zod para query y params
            // (req.query y req.params son readonly en Express 5)
            validated?: {
                query?: Record<string, unknown>;
                params?: Record<string, unknown>;
            };

        }
    }
}