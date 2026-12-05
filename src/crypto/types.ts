export interface GroupParams {
    p: bigint;
    q: bigint;
    g: bigint;
}

export interface AccountState {
  address: string;
  balance: bigint;
  nonce: bigint;
}

export interface TransferTx {
  from: string;
  to: string;
  amount: bigint;
  nonce: bigint;
}

export interface ZkBatchProof {
  commitmentR: bigint;
  responseS: bigint;
  prevStateRoot: string;
  newStateRoot: string;
}

export interface SimpleBatchProof{
    commitmentR: bigint,
    responses: bigint,
    prevStateRoot: string,
    newStateRoot: string
}

export interface CreateBatchProofInput {
  group: GroupParams;
  secretX: bigint;
  prevStateRoot: string;
  newStateRoot: string;
  txs: TransferTx[];
}

export interface VerifyBatchProofInput {
  group: GroupParams;
  publicY: bigint;
  proof: ZkBatchProof;
  txs: TransferTx[];
}

export interface SimulateBatchProofInput {
  group: GroupParams;
  publicY: bigint;
  prevStateRoot: string;
  newStateRoot: string;
  txs: TransferTx[];
}

export interface SequenceBatchInput {
  group: GroupParams;
  secretX: bigint;
  accounts: AccountState[];
  txs: TransferTx[];
}

export interface SequencedBatchResult {
  prevStateRoot: string;
  newStateRoot: string;
  nextAccounts: AccountState[];
  txs: TransferTx[];
  proof: ZkBatchProof;
}

export interface VerifySettlementInput {
  group: GroupParams;
  operatorPublicY: bigint;
  expectedPrevStateRoot: string;
  accounts: AccountState[];
  txs: TransferTx[];
  proof: ZkBatchProof;
}

export type SettlementPlan =
  | {
      valid: true;
      prevStateRoot: string;
      newStateRoot: string;
      nextAccounts: AccountState[];
    }
  | {
      valid: false;
      reason:
        | 'STATE_ROOT_MISMATCH'
        | 'INVALID_PROOF'
        | 'INVALID_TX'
        | 'NEW_STATE_ROOT_MISMATCH';
    };

export interface SettleBatchDbInput {
  batchNumber: number;
  prevStateRoot: string;
  newStateRoot: string;
  nextAccounts: AccountState[];
  txs: TransferTx[];
  proof: ZkBatchProof;
}

export interface SettledBatchRecord {
  batchId: number;
  batchNumber: number;
  prevStateRoot: string;
  newStateRoot: string;
}

export interface RollupServerDeps {
  group: GroupParams;
  operatorPublicY: bigint;
}