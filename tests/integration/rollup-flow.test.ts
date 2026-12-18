import 'dotenv/config';
import { execFileSync } from 'node:child_process';
import { getDiffieHellman } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { deriveOperatorPublicKey, verifyBatchProof } from '../../src/crypto/rollupProof.js';
import { computeStateRoot } from '../../src/crypto/stateRoot.js';
import type { GroupParams, SettleBatchDbInput, TransferTx } from '../../src/crypto/types.js';
import { createPrismaClient } from '../../src/db/client.js';
import { getAllAccounts, settleBatchInTx } from '../../src/db/rollupRepository.js';
import { sequenceBatch } from '../../src/rollup/sequencer.js';
import { verifyAndPrepareSettlement } from '../../src/rollup/verifier.js';

const MIGRATE_TIMEOUT_MS = 60_000;

// RFC 3526 group 14: a safe prime, so 2 generates the subgroup of order (p - 1) / 2.
const p = BigInt(`0x${getDiffieHellman('modp14').getPrime('hex')}`);
const group: GroupParams = { p, q: (p - 1n) / 2n, g: 2n };
const secretX = 123456789n;
const operatorPublicY = deriveOperatorPublicKey(group, secretX);

const aliceToBob: TransferTx = { from: 'alice', to: 'bob', amount: 30n, nonce: 0n };
const aliceToCarol: TransferTx = { from: 'alice', to: 'carol', amount: 50n, nonce: 0n };

// The tests truncate every table, so they never run on the development database itself.
function testDatabaseUrl(): string {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');

  const url = new URL(process.env.DATABASE_URL);
  url.pathname += '_test';
  return url.toString();
}

const databaseUrl = testDatabaseUrl();
const prisma = createPrismaClient(databaseUrl);

async function prepareBatch(batchNumber: number, txs: TransferTx[]): Promise<SettleBatchDbInput> {
  const accounts = await getAllAccounts(prisma);
  const { prevStateRoot, proof } = sequenceBatch({ group, secretX, accounts, txs });
  const plan = verifyAndPrepareSettlement({
    group,
    operatorPublicY,
    expectedPrevStateRoot: prevStateRoot,
    accounts,
    txs,
    proof,
  });

  if (!plan.valid) throw new Error(plan.reason);

  const { newStateRoot, nextAccounts } = plan;
  return { batchNumber, prevStateRoot, newStateRoot, nextAccounts, txs, proof };
}

function settle(input: SettleBatchDbInput) {
  return prisma.$transaction((tx) => settleBatchInTx(tx, input));
}

async function readState() {
  const [accounts, batches, events] = await Promise.all([
    prisma.account.findMany({ orderBy: { address: 'asc' } }),
    prisma.rollupBatch.findMany({ orderBy: { batchNumber: 'asc' } }),
    prisma.chainEvent.findMany({ orderBy: { id: 'asc' } }),
  ]);
  return { accounts, batches, events };
}

beforeAll(() => {
  execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
    env: { ...process.env, DATABASE_URL: databaseUrl },
    stdio: 'pipe',
  });
}, MIGRATE_TIMEOUT_MS);

beforeEach(async () => {
  await prisma.$executeRaw`TRUNCATE accounts, rollup_batches, chain_events RESTART IDENTITY`;
  await prisma.account.createMany({
    data: [
      { address: 'alice', balance: 100n },
      { address: 'bob', balance: 10n },
      { address: 'carol', balance: 0n },
    ],
  });
});

afterAll(() => prisma.$disconnect());

describe('settleBatchInTx', () => {
  it('stores the new balances, nonces and state root', async () => {
    const input = await prepareBatch(1, [aliceToBob]);

    await expect(settle(input)).resolves.toEqual({
      batchId: 1,
      batchNumber: 1,
      prevStateRoot: input.prevStateRoot,
      newStateRoot: input.newStateRoot,
    });

    const accounts = await getAllAccounts(prisma);
    expect(accounts).toHaveLength(3);
    expect(accounts).toEqual(
      expect.arrayContaining([
        { address: 'alice', balance: 70n, nonce: 1n },
        { address: 'bob', balance: 40n, nonce: 0n },
        { address: 'carol', balance: 0n, nonce: 0n },
      ])
    );
    expect(computeStateRoot(accounts)).toBe(input.newStateRoot);
  });

  it('stores everything needed to verify the proof again', async () => {
    await settle(await prepareBatch(1, [aliceToBob]));

    const { batches: [batch], events: [event] } = await readState();

    expect(batch.txCount).toBe(1);
    expect(event).toMatchObject({
      batchNumber: 1,
      eventType: 'BATCH_SETTLED',
      payload: { txs: [{ from: 'alice', to: 'bob', amount: '30', nonce: '0' }] },
    });
    expect(
      verifyBatchProof({
        group,
        publicY: operatorPublicY,
        proof: {
          commitmentR: BigInt(batch.proofCommitment),
          responseS: BigInt(batch.proofResponse),
          prevStateRoot: batch.prevStateRoot,
          newStateRoot: batch.newStateRoot,
        },
        txs: [aliceToBob],
      })
    ).toBe(true);
  });

  it('leaves accounts outside the batch untouched', async () => {
    const { accounts: before } = await readState();
    await settle(await prepareBatch(1, [aliceToBob]));
    const { accounts: after } = await readState();

    expect(after.find(({ address }) => address === 'carol')).toEqual(
      before.find(({ address }) => address === 'carol')
    );
  });

  it('chains the next batch onto the previous one', async () => {
    const first = await prepareBatch(1, [aliceToBob]);
    await settle(first);
    const second = await prepareBatch(2, [{ ...aliceToCarol, nonce: 1n }]);
    await settle(second);

    const { batches } = await readState();
    expect(batches.map(({ batchNumber }) => batchNumber)).toEqual([1, 2]);
    expect(second.prevStateRoot).toBe(first.newStateRoot);
  });

  it('rejects a batch number that is not the next one', async () => {
    const before = await readState();

    await expect(settle(await prepareBatch(2, [aliceToBob]))).rejects.toThrow(
      'Invalid batch number: expected 1, got 2'
    );
    expect(await readState()).toEqual(before);
  });

  it('rejects a batch sequenced from a stale state', async () => {
    const stale = await prepareBatch(2, [aliceToCarol]);
    await settle(await prepareBatch(1, [aliceToBob]));
    const before = await readState();

    await expect(settle(stale)).rejects.toThrow('Stale state root');
    expect(await readState()).toEqual(before);
  });

  it('rejects a new state root that does not match the stored accounts', async () => {
    const input = await prepareBatch(1, [aliceToBob]);
    const before = await readState();

    await expect(settle({ ...input, newStateRoot: input.prevStateRoot })).rejects.toThrow(
      'New state root mismatch'
    );
    expect(await readState()).toEqual(before);
  });

  it('rejects a batch that omits the new state of a recipient', async () => {
    const input = await prepareBatch(1, [aliceToBob]);
    const before = await readState();
    const nextAccounts = input.nextAccounts.filter(({ address }) => address !== 'bob');

    await expect(settle({ ...input, nextAccounts })).rejects.toThrow('New state root mismatch');
    expect(await readState()).toEqual(before);
  });

  it('lets only one of two concurrent settlements through', async () => {
    const winner = await prepareBatch(1, [aliceToBob]);
    const rival = await prepareBatch(1, [aliceToCarol]);

    // Wrapped in an object: returning the bare promise would await the rival before the commit.
    const { rivalOutcome } = await prisma.$transaction(async (tx) => {
      await settleBatchInTx(tx, winner);
      const rivalOutcome = Promise.allSettled([settle(rival)]);

      // Commit only once the rival has passed both checks and is blocked on the unique index.
      await vi.waitFor(async () => {
        const blocked = await prisma.$queryRaw`
          SELECT pid FROM pg_stat_activity
          WHERE datname = current_database() AND wait_event_type = 'Lock'`;
        expect(blocked).toHaveLength(1);
      });

      return { rivalOutcome };
    });

    const [outcome] = await rivalOutcome;
    expect(outcome).toMatchObject({ status: 'rejected', reason: { code: 'P2002' } });

    const { batches } = await readState();
    expect(batches).toHaveLength(1);
    expect(computeStateRoot(await getAllAccounts(prisma))).toBe(winner.newStateRoot);
  });

  it('rolls back the whole batch when the database rejects a balance', async () => {
    const input = await prepareBatch(1, [aliceToBob]);
    const before = await readState();
    const nextAccounts = input.nextAccounts.map((account) =>
      account.address === 'bob' ? { ...account, balance: -1n } : account
    );

    await expect(settle({ ...input, nextAccounts })).rejects.toThrow('accounts_balance_check');
    expect(await readState()).toEqual(before);
  });
});
