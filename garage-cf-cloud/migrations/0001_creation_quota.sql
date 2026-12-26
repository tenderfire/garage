CREATE TABLE IF NOT EXISTS creation_quota (
  singleton INTEGER PRIMARY KEY CHECK(singleton=1),
  window_id INTEGER NOT NULL,
  used INTEGER NOT NULL CHECK(used>=1)
)
