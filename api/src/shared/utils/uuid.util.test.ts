// api/src/shared/utils/uuid.util.test.ts
import { describe, it, expect } from 'vitest';
import { esUuid } from './uuid.util.js';

describe('esUuid', () => {
    it.each([
        '3f1c2b7a-9d4e-4c1a-8b6f-2a5d7e9c0b13',
        '3F1C2B7A-9D4E-4C1A-8B6F-2A5D7E9C0B13',
    ])('acepta %s', (valor) => {
        expect(esUuid(valor)).toBe(true);
    });

    it.each(['', 'abc', '3f1c2b7a9d4e4c1a8b6f2a5d7e9c0b13', '3f1c2b7a-9d4e-4c1a-8b6f-2a5d7e9c0b1', ' 3f1c2b7a-9d4e-4c1a-8b6f-2a5d7e9c0b13'])(
        'rechaza %j',
        (valor) => {
            expect(esUuid(valor)).toBe(false);
        }
    );

    it.each([null, undefined, 42, {}, ['3f1c2b7a-9d4e-4c1a-8b6f-2a5d7e9c0b13']])('rechaza valores que no son texto: %j', (valor) => {
        expect(esUuid(valor)).toBe(false);
    });
});
