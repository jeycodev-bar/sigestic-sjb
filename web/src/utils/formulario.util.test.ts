// web/src/utils/formulario.util.test.ts
import { describe, it, expect } from 'vitest';
import { vacioAIndefinido, vacioANulo } from './formulario.util';

describe('vacioAIndefinido', () => {
    it('convierte string vacío a undefined', () => {
        expect(vacioAIndefinido('')).toBeUndefined();
    });
    it('convierte undefined a undefined', () => {
        expect(vacioAIndefinido(undefined)).toBeUndefined();
    });
    it('preserva un valor no vacío', () => {
        expect(vacioAIndefinido('GM-001')).toBe('GM-001');
    });
});

describe('vacioANulo', () => {
    it('convierte string vacío a null', () => {
        expect(vacioANulo('')).toBeNull();
    });
    it('convierte undefined a null', () => {
        expect(vacioANulo(undefined)).toBeNull();
    });
    it('preserva un valor no vacío', () => {
        expect(vacioANulo('Cambio de aceite realizado')).toBe('Cambio de aceite realizado');
    });
});