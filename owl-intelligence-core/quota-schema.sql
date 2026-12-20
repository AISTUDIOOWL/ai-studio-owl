-- Apply once to the dedicated D1 database. Contains no prompts, files, keys or IP addresses.
CREATE TABLE IF NOT EXISTS owl_runtime_reservations (
  id TEXT PRIMARY KEY NOT NULL,
  day TEXT NOT NULL,
  minute INTEGER NOT NULL,
  principal TEXT NOT NULL,
  project TEXT NOT NULL CHECK (project IN ('owl-ai','owl-image-analysis')),
  attempts INTEGER NOT NULL CHECK (attempts BETWEEN 1 AND 3)
);
CREATE INDEX IF NOT EXISTS owl_runtime_day ON owl_runtime_reservations(day);
CREATE INDEX IF NOT EXISTS owl_runtime_principal_day ON owl_runtime_reservations(day,principal);
CREATE INDEX IF NOT EXISTS owl_runtime_minute ON owl_runtime_reservations(minute,principal);
