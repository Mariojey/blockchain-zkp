import { computeStateRoot } from '../crypto/stateRoot.js';
import { createBatchProof } from '../crypto/rollupProof.js';
import type {
  AccountState,
  SequenceBatchInput,
  SequencedBatchResult,
  TransferTx,
} from '../crypto/types.js';

export function applyTransferToMap(
  accountsMap: Map<string, AccountState>,
  tx: TransferTx
): void {


  if (tx.amount <= 0n) {

    throw new Error(`Invalid transfer amount: ${tx.amount.toString()}`);
  
    }

  if (tx.from === tx.to) {

    throw new Error(`Self-transfer is not allowed for address: ${tx.from}`);
  
}

  const sender = accountsMap.get(tx.from);

  if (!sender) {

    throw new Error(`Sender account not found: ${tx.from}`);
  
    }

  const recipient = accountsMap.get(tx.to);

  if (!recipient) {

    throw new Error(`Recipient account not found: ${tx.to}`);

  }

  if (sender.nonce !== tx.nonce) {

    throw new Error(
      `Invalid nonce for ${tx.from}: expected ${sender.nonce.toString()}, got ${tx.nonce.toString()}`
    );

  }

  if (sender.balance < tx.amount) {

    throw new Error(
      `Insufficient balance for ${tx.from}: has ${sender.balance.toString()}, needs ${tx.amount.toString()}`
    );

  }

  accountsMap.set(tx.from, {
    ...sender,
    balance: sender.balance - tx.amount,
    nonce: sender.nonce + 1n,
  });

  accountsMap.set(tx.to, {
    ...recipient,
    balance: recipient.balance + tx.amount,
  });
}

export function sequenceBatch(input: SequenceBatchInput): SequencedBatchResult {

  const { group, secretX, accounts, txs } = input;

  const prevStateRoot = computeStateRoot(accounts);

  const accountsMap = new Map<string, AccountState>();

  for (const acc of accounts) {

    accountsMap.set(acc.address, { ...acc });

  }

  for (const tx of txs) {

    applyTransferToMap(accountsMap, tx);

  }

  const nextAccounts = Array.from(accountsMap.values());
  
  const newStateRoot = computeStateRoot(nextAccounts);



  const proof = createBatchProof({
    group,
    secretX,
    prevStateRoot,
    newStateRoot,
    txs,
  });

  return {
    prevStateRoot,
    newStateRoot,
    nextAccounts,
    txs,
    proof,
  };
}