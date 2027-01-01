// Misma política que la API (que es quien decide): 12 caracteres y, por bcrypt, 72 bytes como máximo.
export const PASSWORD_MINIMO = 12;
const MAXIMO_BYTES = 72;

/** Mensaje para el usuario, o null si la contraseña cumple. */
export function problemaPassword(password: string): string | null {
    if (password.length < PASSWORD_MINIMO) return `Mínimo ${String(PASSWORD_MINIMO)} caracteres`;
    // Las tildes, eñes y emojis ocupan más de un byte
    if (new TextEncoder().encode(password).length > MAXIMO_BYTES) {
        return 'La contraseña es demasiado larga (las tildes y símbolos cuentan más)';
    }
    return null;
}
