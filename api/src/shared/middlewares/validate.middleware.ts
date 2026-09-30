// api/src/shared/middlewares/validate.middleware.ts
import type { Request, Response, NextFunction } from 'express';
import { z } from 'zod';

type Target = 'body' | 'query' | 'params';

export const validate =
    (schema: z.ZodType, target: Target = 'body') =>
        (req: Request, res: Response, next: NextFunction): void => {
            const result = schema.safeParse(req[target]);

            if (!result.success) {
                res.status(400).json({
                    success: false,
                    error: 'Datos de entrada inválidos',
                    details: z.treeifyError(result.error),
                });
                return;
            }

            if (target === 'body') {
                req.body = result.data;
            } else {
                req.validated ??= {};
                req.validated[target] = result.data as Record<string, unknown>;
            }

            next();
        };