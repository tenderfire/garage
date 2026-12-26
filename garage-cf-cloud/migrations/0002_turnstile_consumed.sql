CREATE TABLE IF NOT EXISTS consumed_turnstile_tokens (
  key_hash TEXT PRIMARY KEY NOT NULL CHECK(length(key_hash)=64),
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS consumed_turnstile_expires ON consumed_turnstile_tokens(expires_at);
