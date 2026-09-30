// web/src/lib/cn.ts
import { clsx, type ClassValue } from 'clsx';

/**
 * Combina clases condicionales de forma segura utilizando clsx.
 * Nota: Al remover tailwind-merge, ya no se resolverán conflictos de clases duplicadas automáticamente.
 * Asegúrate de no enviar clases contradictorias (ej: 'p-4 p-2') al consumir componentes.
 */
export function cn(...inputs: ClassValue[]) {
    return clsx(inputs);
}