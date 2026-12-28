-- Private, editable planning snapshots; no accounting ledger or trip charges are affected.
CREATE TABLE IF NOT EXISTS trip_planning_estimates (
  trip_id TEXT PRIMARY KEY NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  estimate_json TEXT NOT NULL CHECK (json_valid(estimate_json)),
  revision INTEGER NOT NULL CHECK (revision >= 1),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  updated_by TEXT NOT NULL,
  save_id TEXT NOT NULL
);
