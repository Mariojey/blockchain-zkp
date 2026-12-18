-- CreateEnum
CREATE TYPE "chain_event_type" AS ENUM ('BATCH_SETTLED');

-- CreateTable
CREATE TABLE "accounts" (
    "address" VARCHAR(64) NOT NULL,
    "balance" BIGINT NOT NULL,
    "nonce" BIGINT NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("address")
);

-- CreateTable
CREATE TABLE "rollup_batches" (
    "id" SERIAL NOT NULL,
    "batch_number" INTEGER NOT NULL,
    "prev_state_root" VARCHAR(128) NOT NULL,
    "new_state_root" VARCHAR(128) NOT NULL,
    "proof_commitment" TEXT NOT NULL,
    "proof_response" TEXT NOT NULL,
    "tx_count" INTEGER NOT NULL,
    "settled_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rollup_batches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chain_events" (
    "id" SERIAL NOT NULL,
    "batch_number" INTEGER,
    "event_type" "chain_event_type" NOT NULL,
    "payload" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chain_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "rollup_batches_batch_number_key" ON "rollup_batches"("batch_number");

-- AddForeignKey
ALTER TABLE "chain_events" ADD CONSTRAINT "chain_events_batch_number_fkey" FOREIGN KEY ("batch_number") REFERENCES "rollup_batches"("batch_number") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- CHECK constraints cannot be expressed in schema.prisma
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_balance_check" CHECK ("balance" >= 0);
