// web/src/utils/formato.util.ts

/**
 * Utilidades de formateo de fecha y tiempo para presentación en UI,
 * y de conversión de inputs de fecha/hora locales hacia el formato
 * ISO que espera el backend. Fuente única de verdad — evita duplicar
 * lógica de Intl/locale o de conversión de zona horaria en cada feature.
 * Locale fijo: 'es-PE' (Perú). Si la app se internacionaliza a futuro,
 * este es el único archivo que cambia.
 */

const LOCALE = 'es-PE';

// ══════════════════════════════════════════════════════════════════════════
// PRESENTACIÓN — de ISO/Date hacia texto legible
// ══════════════════════════════════════════════════════════════════════════

/** Fecha corta: "31 jul 2026" */
export const formatearFechaCorta = (iso: string | Date): string =>
    new Date(iso).toLocaleDateString(LOCALE, { day: '2-digit', month: 'short', year: 'numeric' });

/** Fecha numérica: "12/7/2026" */
export const formatearFechaNumerica = (iso: string | Date): string =>
    new Date(iso).toLocaleDateString(LOCALE, { day: 'numeric', month: 'numeric', year: 'numeric' });

/** Fecha larga con día de la semana: "lunes, 15 de enero" — para saludos y encabezados */
export const formatearFechaLarga = (iso: string | Date = new Date()): string =>
    new Date(iso).toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' });

/** Fecha y hora: "31 jul 2026, 14:30" */
export const formatearFechaHora = (iso: string | Date): string =>
    new Date(iso).toLocaleString(LOCALE, {
        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });

/** Solo hora con segundos: "14:30:05" — útil para timestamps de auditoría */
export const formatearHora = (fecha: Date): string =>
    fecha.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit', second: '2-digit' });

/** Tiempo relativo tipo "hace 5m" — para notificaciones y feeds de actividad */
export const formatearTiempoRelativo = (iso: string | Date): string => {
    if (!iso) return '';
    const fecha = new Date(iso);
    const ahora = new Date();
    const diferenciaSegundos = Math.floor((ahora.getTime() - fecha.getTime()) / 1000);

    if (diferenciaSegundos < 60) return 'Hace un momento';
    const minutos = Math.floor(diferenciaSegundos / 60);
    if (minutos < 60) return `Hace ${minutos}m`;
    const horas = Math.floor(minutos / 60);
    if (horas < 24) return `Hace ${horas}h`;
    const dias = Math.floor(horas / 24);
    return `Hace ${dias}d`;
};

/**
 * Minutos → "Xh Ym" legible.
 * IMPORTANTE: usa `=== null/undefined`, no `!min` — un valor de 0 minutos
 * es un dato válido (atención instantánea) y no debe mostrarse como "—".
 */
export const formatearDuracion = (min: number | null | undefined): string => {
    if (min === null || min === undefined) return '—';
    const minutos = Math.round(min);
    if (minutos < 60) return `${minutos} min`;
    const h = Math.floor(minutos / 60);
    const m = minutos % 60;
    return m > 0 ? `${h}h ${m}m` : `${h}h`;
};

/** Calificación de satisfacción: "4.5 / 5" */
export const formatearSatisfaccion = (val: number | null | undefined): string =>
    val === null || val === undefined ? '—' : `${val.toFixed(1)} / 5`;

/** Moneda en soles: "S/. 1234.50" */
export const formatearMoneda = (valor: number | string | null | undefined): string => {
    if (valor === null || valor === undefined) return '—';
    return `S/. ${Number(valor).toFixed(2)}`;
};

// ══════════════════════════════════════════════════════════════════════════
// CONVERSIÓN — de inputs de fecha/hora LOCALES hacia ISO para el backend
//
// Un <input type="date"> o type="datetime-local"> siempre devuelve un
// string en hora LOCAL, sin información de zona horaria. Convertirlo a ISO
// concatenando "Z" a mano (`${fecha}T00:00:00.000Z`) es un bug — Perú es
// UTC-5, así que eso desplaza la fecha/hora real hasta 5 horas. Estas
// funciones son la única forma correcta de hacer esa conversión en la app.
// ══════════════════════════════════════════════════════════════════════════

/** Convierte "YYYY-MM-DD" (de un <input type="date">) a ISO real, interpretando
 *  el string como medianoche LOCAL (o fin del día local si finDelDia=true). */
export const aFechaLocalISO = (fechaStr: string, finDelDia = false): string => {
    const [y, m, d] = fechaStr.split('-').map(Number);
    const fecha = finDelDia
        ? new Date(y, m - 1, d, 23, 59, 59, 999)
        : new Date(y, m - 1, d, 0, 0, 0, 0);
    return fecha.toISOString();
};

/** Convierte un Date a "YYYY-MM-DDTHH:mm" en hora LOCAL — formato que
 *  espera el value de un <input type="datetime-local"> como default. */
export const aInputDatetimeLocal = (fecha: Date): string => {
    const offsetMs = fecha.getTimezoneOffset() * 60000;
    return new Date(fecha.getTime() - offsetMs).toISOString().slice(0, 16);
};

/** Fecha de hoy en "YYYY-MM-DD", en hora LOCAL (no usar new Date().toISOString()
 *  para esto — después de las 7pm en Perú, UTC ya cruzó al día siguiente). */
export const obtenerFechaHoyLocal = (): string => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Primer día del mes actual, en "YYYY-MM-DD" local. */
export const obtenerPrimerDiaMesLocal = (): string => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
};

// ══════════════════════════════════════════════════════════════════════════
// PRESENTACIÓN — Cuenta regresiva en el login
// ══════════════════════════════════════════════════════════════════════════
/** 
 * Segundos → "Xh Ym Zs" o "Ym Zs" legible.
 * Oculta las horas o minutos si son cero para una interfaz más limpia.
 */
export const formatearCuentaRegresiva = (totalSegundos: number): string => {
    if (!totalSegundos || totalSegundos <= 0) return '0s';

    const horas = Math.floor(totalSegundos / 3600);
    const minutos = Math.floor((totalSegundos % 3600) / 60);
    const segundos = Math.floor(totalSegundos % 60);

    if (horas > 0) {
        // Ejemplo: 23h 51m 32s
        return `${horas}h ${minutos.toString().padStart(2, '0')}m ${segundos.toString().padStart(2, '0')}s`;
    }

    if (minutos > 0) {
        // Ejemplo: 15m 05s
        return `${minutos}m ${segundos.toString().padStart(2, '0')}s`;
    }

    // Ejemplo: 45s
    return `${segundos}s`;
};