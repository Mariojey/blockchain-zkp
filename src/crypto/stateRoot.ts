import { createHash } from 'node:crypto';
import type { AccountState } from './types.js';

export function computeStateRoot(accounts: AccountState[]): string {

  const sorted = [...accounts].sort((a, b) => a.address.localeCompare(b.address));

  const hash = createHash('sha256');

  for (const acc of sorted) {

    hash.update(`${acc.address}:${acc.balance.toString()}:${acc.nonce.toString()};`);
  
}

  return hash.digest('hex');
}