-- Round-specific private publication proof. Anonymous play remains available.
ALTER TABLE biblillion_rounds ADD COLUMN publication_key_hash TEXT;
CREATE TABLE biblillion_player_names(
 id TEXT PRIMARY KEY, name TEXT NOT NULL, normalized_name TEXT NOT NULL UNIQUE,
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
 created_at TEXT NOT NULL, reviewed_at TEXT, reviewed_by TEXT
);
CREATE TABLE biblillion_leaderboard(
 round_id TEXT PRIMARY KEY REFERENCES biblillion_rounds(id),
 name_id TEXT NOT NULL REFERENCES biblillion_player_names(id),
 published_at TEXT NOT NULL, hidden INTEGER NOT NULL DEFAULT 0 CHECK(hidden IN (0,1))
);
