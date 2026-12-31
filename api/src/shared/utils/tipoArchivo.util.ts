// El tipo se deduce de los primeros bytes: el nombre y el Content-Type los decide el cliente
export type Extension = 'jpg' | 'png' | 'webp' | 'pdf';

export const MIME_POR_EXTENSION: Record<Extension, string> = {
    jpg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    pdf: 'application/pdf',
};

export function detectarExtension(b: Buffer): Extension | null {
    if (b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg';
    if (b.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) return 'png';
    if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'webp';
    if (b.toString('latin1', 0, 5) === '%PDF-') return 'pdf';
    return null;
}

/** Nombre para mostrar y descargar: sin rutas ni controles, con la extensión real. */
export function nombreSeguro(original: string, extension: Extension): string {
    const base = (original.split(/[\\/]/).pop() ?? '')
        .replace(/\.[^.]*$/, '')
        // eslint-disable-next-line no-control-regex
        .replace(/[\u0000-\u001f\u007f"<>:|?*\u202a-\u202e\u2066-\u2069]/g, '')
        .trim()
        .slice(0, 120);
    return `${base || 'archivo'}.${extension}`;
}
