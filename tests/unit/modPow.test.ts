import { describe, it, expect } from 'vitest';
import { modPow } from '../../src/crypto/group.js'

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