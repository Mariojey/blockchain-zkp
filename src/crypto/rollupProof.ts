import { GroupParams, TransferTx, ZkBatchProof } from "./types";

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