-- Additive non-destructive migration. Every existing row retains id, author,
-- recipe, revision and timestamps. All existing spray values default to [].
-- SQLite updates the base recipe and this column atomically in the same row.
ALTER TABLE gallery_entries ADD COLUMN spray TEXT NOT NULL DEFAULT '[]'
  CHECK(length(CAST(spray AS BLOB))<=524288);
