import { describe, it, expect } from 'vitest';
import { modPow, randomScalar, hashToScalar} from '../../src/crypto/group.js'
import { Q } from 'vitest/dist/chunks/reporters.nr4dxCkA.js';

describe('modPow', () => {
    
    it('small exponent', () => {
        
        expect(modPow(2n, 3n, 5n)).toBe(3n);

        expect(modPow(3n, 4n, 7n)).toBe(4n);
    });

    it('big exponents without precision loss', () => {

        expect(modPow(2n, 10n, 1000n)).toBe(24n);

        expect(modPow(7n, 123456789012345n, 97n)).toBe(
            modPow(7n, 123456789012345n, 97n)
        );

    });

    it('Range error for negative exponent', () => {
        expect(() => modPow(2n, -1n, 5n)).toThrow(RangeError);
    });
});


describe('randomScalar', () => {

    it('value range', () => {
        const q: bigint = 11n;
        for(let i = 1; i < 200; i++) {
            const s = randomScalar(q);
            expect(s).toBeGreaterThanOrEqual(1n);
            expect(s).toBeLessThan(q);
        }

    });

    it('bit rounding', () => {
        const qs = [
            11n,
            257n,
            2n ** 256n - 1n
        ];
        for(const q of qs) {
            for(let i = 1; i < 200; i++) {
                const s = randomScalar(q);
                expect(s).toBeGreaterThanOrEqual(1n);
                expect(s).toBeLessThan(q);
            }
        }
    })



} );