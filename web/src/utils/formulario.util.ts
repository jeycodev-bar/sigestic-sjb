// web/src/utils/formulario.util.ts — firma actualizada, misma implementación
/**
 * Normaliza un campo de formulario al payload que espera el backend: un
 * valor vacío ('') significa "el usuario no seleccionó/escribió nada" y
 * debe convertirse a undefined, para que el backend lo trate como ausente
 * en vez de como un valor real.
 *
 * Genérico sobre T para cubrir tanto campos de texto libre (string |
 * undefined) como selects tipados contra un enum cerrado (ej.
 * EstadoMantenimiento | '') sin perder el tipo estrecho en el resultado.
 */
export function vacioAIndefinido<T extends string>(valor: T | '' | undefined): T | undefined {
    return valor === '' || valor === undefined ? undefined : valor;
}

export function vacioANulo<T extends string>(valor: T | '' | undefined): T | null {
    return valor === '' || valor === undefined ? null : valor;
}