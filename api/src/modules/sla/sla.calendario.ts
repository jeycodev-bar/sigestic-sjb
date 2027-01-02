// Tiempo hábil. Funciones puras. Perú no usa horario de verano: America/Lima es UTC-5 todo el año.
const DESFASE_LIMA_MS = 5 * 3_600_000;
const DIA_MS = 86_400_000;
const MAX_DIAS = 3_660;

export interface Calendario {
    /** dia_semana ISO: 1 = lunes … 7 = domingo. Minutos desde la medianoche de Lima. */
    franjas: readonly { dia_semana: number; inicio_min: number; fin_min: number }[];
    /** Fechas no laborables en formato AAAA-MM-DD. */
    feriados: ReadonlySet<string>;
}

/** Tramos hábiles (en milisegundos UTC) del día local que empieza en `medianoche`. */
function tramos(medianoche: number, cal: Calendario): [number, number][] {
    const fecha = new Date(medianoche); // sus componentes UTC son la fecha local
    if (cal.feriados.has(fecha.toISOString().slice(0, 10))) return [];
    const dia = fecha.getUTCDay() || 7;
    return cal.franjas
        .filter((f) => f.dia_semana === dia)
        .sort((a, b) => a.inicio_min - b.inicio_min)
        .map((f) => [
            medianoche + f.inicio_min * 60_000 + DESFASE_LIMA_MS,
            medianoche + f.fin_min * 60_000 + DESFASE_LIMA_MS,
        ]);
}

const medianocheLocal = (instante: number) => Math.floor((instante - DESFASE_LIMA_MS) / DIA_MS) * DIA_MS;

export function segundosHabiles(desde: Date, hasta: Date, cal: Calendario): number {
    let total = 0;
    const fin = hasta.getTime();
    for (let dia = medianocheLocal(desde.getTime()); dia <= medianocheLocal(fin); dia += DIA_MS) {
        for (const [a, b] of tramos(dia, cal)) {
            total += Math.max(0, Math.min(b, fin) - Math.max(a, desde.getTime()));
        }
    }
    return Math.round(total / 1000);
}

/** Instante en que se cumplen `segundos` hábiles desde `desde`. Null si el calendario no lo permite. */
export function sumarSegundosHabiles(desde: Date, segundos: number, cal: Calendario): Date | null {
    let resto = segundos * 1000;
    if (resto <= 0) return desde;
    let dia = medianocheLocal(desde.getTime());
    for (let i = 0; i < MAX_DIAS; i++, dia += DIA_MS) {
        for (const [a, b] of tramos(dia, cal)) {
            const inicio = Math.max(a, desde.getTime());
            if (b <= inicio) continue;
            if (b - inicio >= resto) return new Date(inicio + resto);
            resto -= b - inicio;
        }
    }
    return null;
}
