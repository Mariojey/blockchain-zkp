import { randomBytes, createHash} from 'node:crypto'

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

export function randomScalar(q: bigint): bigint {

    const byteLength = Math.ceil(q.toString(2).length / 8)

    while(true){

        const buf = randomBytes(byteLength);


        const candidate = BigInt('0x' + buf.toString('hex'));

        if(candidate >= 1n && candidate < q){

            return candidate;
        }
    }
}

export function hashToScalar(parts: Array<string | bigint>, q: bigint) : bigint {

    const hash = createHash('sha256');

    for(const part of parts) {

        const str = typeof part === 'bigint' ? part.toString(16) : part;

        hash.update(str);

        hash.update('|');

    }

    const digest = BigInt('0x' + hash.digest('hex'));

    return digest % q;
}