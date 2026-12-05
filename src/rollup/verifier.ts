import { computeStateRoot } from '../crypto/stateRoot.js';
import { verifyBatchProof } from '../crypto/rollupProof.js';
import { applyTransferToMap } from './sequencer.js';
import type {
  AccountState,
  SettlementPlan,
  VerifySettlementInput,
} from '../crypto/types.js';

export function verifyAndPrepareSettlement(
  input: VerifySettlementInput
): SettlementPlan {

  const { group, operatorPublicY, expectedPrevStateRoot, accounts, txs, proof } = input;

  const actualPrevStateRoot = computeStateRoot(accounts);

  if (proof.prevStateRoot !== expectedPrevStateRoot || actualPrevStateRoot !== expectedPrevStateRoot) 
  {
    return {
      valid: false,
      reason: 'STATE_ROOT_MISMATCH',
    };

  }

  const accountsMap = new Map<string, AccountState>();

  for (const acc of accounts) {

    accountsMap.set(acc.address, { ...acc });

  }

  try {

    for (const tx of txs) {
      applyTransferToMap(accountsMap, tx);
    }

  } catch {

    return {
      valid: false,
      reason: 'INVALID_TX',
    };

  }

  const nextAccounts = Array.from(accountsMap.values());

  const computedNewStateRoot = computeStateRoot(nextAccounts);

  if (proof.newStateRoot !== computedNewStateRoot) {

    return {
      valid: false,
      reason: 'NEW_STATE_ROOT_MISMATCH',
    };

  }

  const isProofValid = verifyBatchProof({
    group,
    publicY: operatorPublicY,
    proof,
    txs,
  });


  if (!isProofValid) {

    return {
      valid: false,
      reason: 'INVALID_PROOF',
    };
    
  }

  return {
    valid: true,
    prevStateRoot: actualPrevStateRoot,
    newStateRoot: computedNewStateRoot,
    nextAccounts,
  };
}