// api/src/shared/utils/fecha.util.ts

/**
 * Fechas de negocio en hora de Lima. Perú no usa horario de verano, así que
 * America/Lima es UTC−5 todo el año. Así "hoy", "este mes" y el año del número
 * de ticket no dependen de la zona horaria del servidor (en la nube suele ser UTC).
 */
const OFFSET_LIMA_MS = 5 * 60 * 60 * 1000;
const MS_POR_DIA = 24 * 60 * 60 * 1000;

export interface PartesFechaLima {
    anio: number;
    /** 0 = enero … 11 = diciembre */
    mes: number;
    dia: number;
}

export function partesLima(fecha: Date = new Date()): PartesFechaLima {
    // Con el instante desplazado, los getters UTC devuelven la hora de pared de Lima
    const lima = new Date(fecha.getTime() - OFFSET_LIMA_MS);
    return { anio: lima.getUTCFullYear(), mes: lima.getUTCMonth(), dia: lima.getUTCDate() };
}

export function anioActualLima(fecha: Date = new Date()): number {
    return partesLima(fecha).anio;
}

/** Instante en que empieza el día (hora de Lima) que contiene a `fecha`. */
export function inicioDelDiaLima(fecha: Date = new Date()): Date {
    const { anio, mes, dia } = partesLima(fecha);
    return new Date(Date.UTC(anio, mes, dia) + OFFSET_LIMA_MS);
}

/** Último milisegundo del día de Lima, `dias` días después del día de `fecha`. */
export function finDelDiaLimaEnNDias(dias: number, fecha: Date = new Date()): Date {
    return new Date(inicioDelDiaLima(fecha).getTime() + (dias + 1) * MS_POR_DIA - 1);
}

/** Instante en que empieza el mes de Lima, `meses` meses antes del mes de `fecha`. */
export function inicioDeMesLimaHace(meses: number, fecha: Date = new Date()): Date {
    const { anio, mes } = partesLima(fecha);
    return new Date(Date.UTC(anio, mes - meses, 1) + OFFSET_LIMA_MS);
}

/** Días de calendario (Lima) desde hoy hasta `fecha`; negativo si ya pasó. */
export function diasHastaLima(fecha: Date, ahora: Date = new Date()): number {
    const dif = inicioDelDiaLima(fecha).getTime() - inicioDelDiaLima(ahora).getTime();
    return Math.round(dif / MS_POR_DIA);
}
