CREATE TABLE IF NOT EXISTS gallery_authors(
  author_hash TEXT PRIMARY KEY NOT NULL CHECK(length(author_hash)=64),
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS gallery_entries(
  id TEXT PRIMARY KEY NOT NULL CHECK(length(id)=36),
  author_hash TEXT NOT NULL REFERENCES gallery_authors(author_hash),
  revision INTEGER NOT NULL CHECK(revision>=1),
  model_name TEXT NOT NULL,
  color TEXT,
  recipe TEXT NOT NULL CHECK(length(CAST(recipe AS BLOB))<=16384),
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS gallery_entries_recent ON gallery_entries(created_at DESC,id DESC);
CREATE INDEX IF NOT EXISTS gallery_entries_owner ON gallery_entries(author_hash,created_at DESC,id DESC);
CREATE TABLE IF NOT EXISTS gallery_publish_quota(
  singleton INTEGER PRIMARY KEY CHECK(singleton=1),
  window_id INTEGER NOT NULL,
  used INTEGER NOT NULL CHECK(used>=1)
);
