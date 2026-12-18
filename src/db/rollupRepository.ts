import { computeStateRoot } from '../crypto/stateRoot.js';
import type {
  AccountState,
  SettleBatchDbInput,
  SettledBatchRecord,
} from '../crypto/types.js';
import { ChainEventType, type Prisma } from '../generated/prisma/client.js';

export async function getAllAccounts(db: Prisma.TransactionClient): Promise<AccountState[]> {
  return db.account.findMany({ select: { address: true, balance: true, nonce: true } });
}

/**
 * Persists a batch already accepted by `verifyAndPrepareSettlement`.
 * Must run inside a transaction: any throw has to roll back every write.
 */
export async function settleBatchInTx(
  tx: Prisma.TransactionClient,
  input: SettleBatchDbInput
): Promise<SettledBatchRecord> {
  const { batchNumber, prevStateRoot, newStateRoot, nextAccounts, txs, proof } = input;

  const lastBatch = await tx.rollupBatch.findFirst({
    orderBy: { batchNumber: 'desc' },
    select: { batchNumber: true },
  });
  const expectedBatchNumber = (lastBatch?.batchNumber ?? 0) + 1;

  if (batchNumber !== expectedBatchNumber) {
    throw new Error(`Invalid batch number: expected ${expectedBatchNumber}, got ${batchNumber}`);
  }

  const currentStateRoot = computeStateRoot(await getAllAccounts(tx));

  if (prevStateRoot !== currentStateRoot) {
    throw new Error(`Stale state root: expected ${currentStateRoot}, got ${prevStateRoot}`);
  }

  // A concurrent settlement of the same batch number waits here and fails on the unique index.
  const batch = await tx.rollupBatch.create({
    data: {
      batchNumber,
      prevStateRoot,
      newStateRoot,
      proofCommitment: proof.commitmentR.toString(),
      proofResponse: proof.responseS.toString(),
      txCount: txs.length,
    },
  });

  const touchedAddresses = new Set(txs.flatMap(({ from, to }) => [from, to]));

  for (const { address, balance, nonce } of nextAccounts) {
    if (!touchedAddresses.has(address)) continue;

    await tx.account.update({ where: { address }, data: { balance, nonce } });
  }

  const storedStateRoot = computeStateRoot(await getAllAccounts(tx));

  if (storedStateRoot !== newStateRoot) {
    throw new Error(`New state root mismatch: expected ${newStateRoot}, got ${storedStateRoot}`);
  }

  await tx.chainEvent.create({
    data: {
      batchNumber,
      eventType: ChainEventType.BATCH_SETTLED,
      payload: {
        txs: txs.map(({ from, to, amount, nonce }) => ({
          from,
          to,
          amount: amount.toString(),
          nonce: nonce.toString(),
        })),
      },
    },
  });

  return { batchId: batch.id, batchNumber, prevStateRoot, newStateRoot };
}
