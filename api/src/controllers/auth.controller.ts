// api/src/controllers/auth.controller.ts
import type { Request, Response } from 'express';
import { AuthService } from '../services/auth.service.js';
import prisma from '../config/prisma.js';

export class AuthController {
    static async login(req: Request, res: Response): Promise<void> {
        try {
            const { email, password } = req.body;

            if (!email || !password) {
                res.status(400).json({ success: false, error: 'Email y contraseña son requeridos' });
                return;
            }

            const resultado = await AuthService.login(email, password);
            res.status(200).json({ success: true, mensaje: 'Autenticación exitosa', data: resultado });
        } catch (error: any) {
            res.status(401).json({ success: false, error: error.message || 'Error en autenticación' });
        }
    }

    static async getMe(req: Request, res: Response): Promise<void> {
        try {
            const userId = req.usuario?.id;

            if (!userId) {
                res.status(400).json({ success: false, error: 'ID de usuario no disponible en el token' });
                return;
            }

            // Traemos el usuario y su área asociada
            const usuario = await prisma.usuario.findUnique({
                where: { id: userId },
                select: {
                    id: true,
                    nombre: true,
                    email: true,
                    rol: true,
                    area_id: true, // ← campo escalar — necesario para TicketForm y AsignarUsuarioModal
                    area: { select: { id: true, nombre: true } } // Solo extraemos datos seguros del área
                }
            });

            if (!usuario) {
                res.status(404).json({ success: false, error: 'Usuario no encontrado' });
                return;
            }

            res.status(200).json({ success: true, data: usuario });
        } catch (error: any) {
            res.status(500).json({ success: false, error: 'Error del servidor al obtener sesión' });
        }
    }
}