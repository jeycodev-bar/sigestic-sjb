// api/src/shared/utils/mailer.util.ts
import nodemailer from 'nodemailer';
import { textoAHtml } from '#shared/utils/correo.util.js';
import { env } from '#shared/config/env.js';

const transporter = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_PORT === 465, // true solo para port 465, false para otros (como 587)
    auth: {
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
    },

    // Sin esto, un host inalcanzable puede colgar el worker varios segundos
    // por intento antes de fallar — con concurrencia 1, eso bloquea toda la
    // cola detrás de él. Con timeouts cortos, falla rápido y libera el
    // worker para procesar el siguiente job.
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 5000,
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
            from: env.SMTP_FROM ?? env.SMTP_USER,
            to: opciones.to,
            subject: opciones.subject,
            text: opciones.text,
            html: opciones.html ?? textoAHtml(opciones.text),
        });
    } catch (error) {
        console.error('[Nodemailer] Error al enviar el correo:', error);
        throw error;
    }
};