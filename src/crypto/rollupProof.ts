export interface SimpleBatchProof{
    commitmentR: bigint,
    responses: bigint,
    prevStateRoot: string,
    newStateRoot: string
}