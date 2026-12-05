import { createHash } from 'node:crypto';
import { modPow, randomScalar, hashToScalar } from './group.js';
import type {
  GroupParams,
  TransferTx,
  ZkBatchProof,
  CreateBatchProofInput,
  VerifyBatchProofInput,
  SimulateBatchProofInput,
} from './types.js';

function hashTransactions(txs: TransferTx[]): string {

  const hash = createHash('sha256');

  for (const tx of txs) {
    hash.update(
      `${tx.from}->${tx.to}:${tx.amount.toString()}:nonce=${tx.nonce.toString()};`
    );
  }
  
  return hash.digest('hex');
}

function buildChallenge(
  group: GroupParams,
  publicY: bigint,
  commitmentR: bigint,
  prevStateRoot: string,
  newStateRoot: string,
  txs: TransferTx[]
): bigint {
  const txDigest = hashTransactions(txs);
  return hashToScalar(
    [
      'schnorr-rollup-batch-v1',
      group.p,
      group.q,
      group.g,
      publicY,
      commitmentR,
      prevStateRoot,
      newStateRoot,
      txDigest,
    ],
    group.q
  );
}

export function deriveOperatorPublicKey(group: GroupParams, secretX: bigint): bigint {

  return modPow(group.g, secretX, group.p);

}

export function createBatchProof(input: CreateBatchProofInput): ZkBatchProof {

  const { group, secretX, prevStateRoot, newStateRoot, txs } = input;

  const publicY = deriveOperatorPublicKey(group, secretX);

  const r = randomScalar(group.q);

  const commitmentR = modPow(group.g, r, group.p);

  const challengeC = buildChallenge(
    group,
    publicY,
    commitmentR,
    prevStateRoot,
    newStateRoot,
    txs
  );

  // s = (r + c * x) mod q

  const rawS = (r + ((challengeC * secretX) % group.q)) % group.q;

  const responseS = rawS < 0n ? rawS + group.q : rawS;

  return {
    commitmentR,
    responseS,
    prevStateRoot,
    newStateRoot,
  };

}

export function verifyBatchProof(input: VerifyBatchProofInput): boolean {

  const { group, publicY, proof, txs } = input;

  if (proof.commitmentR <= 0n || proof.commitmentR >= group.p) {
    return false;
  }

  if (proof.responseS < 0n || proof.responseS >= group.q) {
    return false;
  }

  const challengeC = buildChallenge(
    group,
    publicY,
    proof.commitmentR,
    proof.prevStateRoot,
    proof.newStateRoot,
    txs
  );


  const lhs = modPow(group.g, proof.responseS, group.p);


  const yPowC = modPow(publicY, challengeC, group.p);

  const rhs = (proof.commitmentR * yPowC) % group.p;

  return lhs === rhs;
}

export function simulateBatchProof(input: SimulateBatchProofInput): ZkBatchProof {

  const { group, publicY, prevStateRoot, newStateRoot, txs } = input;


  const responseS = randomScalar(group.q);

  const challengeC = hashToScalar(
    [
      'schnorr-rollup-batch-v1',
      group.p,
      group.q,
      group.g,
      publicY,
      prevStateRoot,
      newStateRoot,
      hashTransactions(txs),
      responseS,
    ],
    group.q
  );

  const yPowC = modPow(publicY, challengeC, group.p);

  const yPowCInv = modPow(yPowC, group.p - 2n, group.p); 

  const gPowS = modPow(group.g, responseS, group.p);

  const commitmentR = (gPowS * yPowCInv) % group.p;

  return {
    commitmentR,
    responseS,
    prevStateRoot,
    newStateRoot,
  };
}