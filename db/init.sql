CREATE TABLE IF NOT EXISTS accounts (
    address VARCHAR(64) PRIMARY KEY,
    balance BIGINT NOT NULL CHECK (balance >= 0)
    nonce BIGINT NOT NULL DEFAULT 0,

    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);


CREATE TABLE IF NOT EXISTS rollup_batches (
    batch_number SERIAL PRIMARY KEY,
    prev_state_root VARCHAR(128) NOT NULL,
    new_state_root VARCHAR(128) NOT NULL,
    proof_commitment TEXT NOT NULL,
    proof_response TEXT NOT NULL,
    tx_count INTEGER NOT NULL,
    settled_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);


CREATE TABLE IF NOT EXISTS chain_events(
    id SERIAL PRIMARY KEY,
    batch_number INTEGER REFERENCES rollup_batches(batch_number),
    event_type VARCHAR(32) NOT NULL,
    payload JSON NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);