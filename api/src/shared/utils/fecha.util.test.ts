// api/src/shared/utils/fecha.util.test.ts
import { describe, it, expect } from "vitest";
import {
    anioActualLima,
    diasHastaLima,
    finDelDiaLimaEnNDias,
    inicioDeMesLimaHace,
    inicioDelDiaLima,
    partesLima,
} from "./fecha.util.js";

describe("fecha.util (hora de Lima, UTC−5)", () => {
    it("partesLima devuelve la fecha de pared de Lima", () => {
        // 02:00 UTC del 1 de enero = 21:00 del 31 de diciembre en Lima
        expect(partesLima(new Date("2027-01-01T02:00:00Z"))).toEqual({ anio: 2026, mes: 11, dia: 31 });
    });

    it("el año del ticket cambia a las 00:00 de Lima, no a las 00:00 UTC", () => {
        expect(anioActualLima(new Date("2027-01-01T04:59:59Z"))).toBe(2026);
        expect(anioActualLima(new Date("2027-01-01T05:00:00Z"))).toBe(2027);
    });

    it("inicioDelDiaLima es medianoche de Lima expresada en UTC", () => {
        expect(inicioDelDiaLima(new Date("2026-11-19T03:00:00Z")).toISOString()).toBe("2026-11-18T05:00:00.000Z");
        expect(inicioDelDiaLima(new Date("2026-11-19T15:30:00Z")).toISOString()).toBe("2026-11-19T05:00:00.000Z");
    });

    it("finDelDiaLimaEnNDias es el último milisegundo del día N", () => {
        const fin = finDelDiaLimaEnNDias(7, new Date("2026-11-19T15:30:00Z"));
        expect(fin.toISOString()).toBe("2026-11-27T04:59:59.999Z");
    });

    it("inicioDeMesLimaHace cruza el cambio de año", () => {
        expect(inicioDeMesLimaHace(5, new Date("2026-03-10T12:00:00Z")).toISOString()).toBe("2025-10-01T05:00:00.000Z");
        expect(inicioDeMesLimaHace(0, new Date("2026-03-10T12:00:00Z")).toISOString()).toBe("2026-03-01T05:00:00.000Z");
    });

    it("diasHastaLima cuenta días de calendario, no bloques de 24 horas", () => {
        const ahora = new Date("2026-11-19T15:00:00Z"); // 10:00 en Lima
        expect(diasHastaLima(new Date("2026-11-20T14:30:00Z"), ahora)).toBe(1); // mañana 09:30 → 1 día
        expect(diasHastaLima(new Date("2026-11-19T20:00:00Z"), ahora)).toBe(0); // hoy
        expect(diasHastaLima(new Date("2026-11-18T20:00:00Z"), ahora)).toBe(-1); // ayer
    });
});
