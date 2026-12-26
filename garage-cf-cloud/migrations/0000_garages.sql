CREATE TABLE IF NOT EXISTS garages (
  key_hash TEXT PRIMARY KEY NOT NULL CHECK(length(key_hash)=64),
  revision INTEGER NOT NULL CHECK(revision>=1),
  snapshot TEXT NOT NULL CHECK(length(CAST(snapshot AS BLOB))<=1572864),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
)
