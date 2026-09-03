// web/src/lib/text.ts

/** Convierte un string a Title Case (ej: "juan perez" → "Juan Perez") */
export const toTitleCase = (str: string): string =>
    str.replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());

/** Extrae hasta 2 iniciales de un nombre completo (ej: "Juan Perez" → "JP") */
export const obtenerIniciales = (nombre?: string): string => {
    if (!nombre) return 'U';
    return nombre
        .split(' ')
        .slice(0, 2)
        .map((n) => n.charAt(0).toUpperCase())
        .join('');
};