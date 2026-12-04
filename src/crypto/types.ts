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