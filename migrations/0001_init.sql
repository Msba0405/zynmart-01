PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS participants (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  wallet TEXT NOT NULL,
  wallet_normalized TEXT NOT NULL UNIQUE,
  proof TEXT NOT NULL,
  proof_url TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  reward_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (reward_status IN ('unpaid','paid')),
  created_at TEXT NOT NULL,
  reviewed_at TEXT,
  paid_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_participants_status_created
ON participants(status, created_at DESC);

CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash TEXT PRIMARY KEY,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_expiry
ON admin_sessions(expires_at);

-- Hard limit enforced in the database, including concurrent submissions.
CREATE TRIGGER IF NOT EXISTS trg_participants_max_1000
BEFORE INSERT ON participants
WHEN (SELECT COUNT(*) FROM participants) >= 1000
BEGIN
  SELECT RAISE(ABORT, 'campaign_full');
END;
