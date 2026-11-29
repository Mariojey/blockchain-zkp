export function modPow(base:bigint, exp:bigint, mod: bigint): bigint {
    
    if (mod === 1n) {
        return 0n;
    }

    if(exp < 0n){
        throw new RangeError("Negative exponent");
    }

    let result = 1n;

    base = ((base % mod) + mod) % mod;

    while(exp > 0n) {

        if ((exp & 1n) === 1n){
            result = (result * base) % mod;
        }

        exp = exp >> 1n;

        base = (base * base) % mod;

    }

    return result;

}