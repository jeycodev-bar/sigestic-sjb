import { describe, expect, it } from 'vitest';
import { problemaPassword } from './password';

describe('política de contraseñas', () => {
    it('acepta entre 12 caracteres y 72 bytes', () => {
        expect(problemaPassword('a'.repeat(12))).toBeNull();
        expect(problemaPassword('a'.repeat(72))).toBeNull();
        expect(problemaPassword('ñ'.repeat(36))).toBeNull();
    });
    it('rechaza las cortas y las que superan 72 bytes aunque tengan pocos caracteres', () => {
        expect(problemaPassword('a'.repeat(11))).toMatch(/Mínimo/);
        expect(problemaPassword('a'.repeat(73))).toMatch(/larga/);
        expect(problemaPassword('ñ'.repeat(37))).toMatch(/larga/);
    });
});
