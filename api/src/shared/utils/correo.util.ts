export const idTrabajoCorreo = (notificacionId: string) => `correo-${notificacionId}`;

const ENTIDADES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Texto de usuario convertido en HTML seguro, conservando los saltos de línea. */
export function textoAHtml(texto: string): string {
    const seguro = texto.replace(/[&<>"']/g, (c) => ENTIDADES[c] ?? c);
    return `<p>${seguro.replace(/\r?\n/g, '<br>')}</p>`;
}
