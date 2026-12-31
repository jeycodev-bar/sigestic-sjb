// api/src/modules/ticket/adjunto.controller.ts
import type { Request, Response, NextFunction } from 'express';
import { usuarioAutenticado, extraerParamId } from '#shared/utils/request.utils.js';
import { obtenerAdjunto, retirarAdjunto, subirAdjunto } from './casos-de-uso/adjuntos.js';

export class AdjuntoController {
    static async subir(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const ticketId = extraerParamId(req.params, 'id', next);
            if (ticketId === null) return;
            const { id, rol } = usuarioAutenticado(req);
            const esPublico = (req.body as { es_publico?: string }).es_publico === 'true';
            const adjunto = await subirAdjunto(ticketId, { id, rol }, req.file, esPublico);
            res.status(201).json({ success: true, data: adjunto, message: 'Archivo adjuntado' });
        } catch (error) { next(error); }
    }

    static async descargar(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const ticketId = extraerParamId(req.params, 'id', next);
            if (ticketId === null) return;
            const adjuntoId = extraerParamId(req.params, 'adjuntoId', next);
            if (adjuntoId === null) return;
            const { id, rol } = usuarioAutenticado(req);
            const { archivo, nombre } = await obtenerAdjunto(ticketId, adjuntoId, { id, rol });
            res.setHeader('Cache-Control', 'private, no-store');
            res.download(archivo, nombre, (error: Error | undefined) => {
                if (error && !res.headersSent) next(error);
            });
        } catch (error) { next(error); }
    }

    static async retirar(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const ticketId = extraerParamId(req.params, 'id', next);
            if (ticketId === null) return;
            const adjuntoId = extraerParamId(req.params, 'adjuntoId', next);
            if (adjuntoId === null) return;
            const { id, rol } = usuarioAutenticado(req);
            await retirarAdjunto(ticketId, adjuntoId, { id, rol });
            res.json({ success: true, message: 'Archivo retirado' });
        } catch (error) { next(error); }
    }
}
