// api/src/utils/mailer.util.ts
import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465, // true solo para port 465, false para otros (como 587)
    auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
    },
});

interface OpcionesCorreo {
    to: string;
    subject: string;
    text: string;
    html?: string;
}

export const enviarCorreoSMTP = async (opciones: OpcionesCorreo): Promise<void> => {
    try {
        await transporter.sendMail({
            from: env.SMTP_FROM,
            to: opciones.to,
            subject: opciones.subject,
            text: opciones.text,
            html: opciones.html || `<p>${opciones.text.replace(/\n/g, '<br>')}</p>`,
        });
    } catch (error) {
        console.error('[Nodemailer] Error al enviar el correo:', error);
        throw error;
    }
};