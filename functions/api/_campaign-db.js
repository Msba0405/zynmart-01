export async function ensureCampaignSchema(db) {
  await db.prepare(`
    CREATE TABLE IF NOT EXISTS campaign_counter (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      remaining INTEGER NOT NULL CHECK (remaining >= 0),
      updated_at TEXT NOT NULL
    )
  `).run();
  await db.prepare(
    "INSERT OR IGNORE INTO campaign_counter (id, remaining, updated_at) VALUES (1, 1000, datetime('now'))"
  ).run();
  await db.prepare(`
    CREATE TABLE IF NOT EXISTS campaign_participants (
      wallet TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `).run();

  const info = await db.prepare("PRAGMA table_info(campaign_participants)").all();
  const columns = new Set((info.results || []).map(column => column.name));
  if (!columns.has("pi_username")) {
    await db.prepare("ALTER TABLE campaign_participants ADD COLUMN pi_username TEXT NOT NULL DEFAULT ''").run();
  }
  if (!columns.has("participation_code")) {
    await db.prepare("ALTER TABLE campaign_participants ADD COLUMN participation_code TEXT").run();
  }
  await db.prepare("CREATE UNIQUE INDEX IF NOT EXISTS idx_campaign_participants_code ON campaign_participants(participation_code) WHERE participation_code IS NOT NULL").run();
  await db.prepare(`
    CREATE TABLE IF NOT EXISTS campaign_evidence (
      sha256 TEXT PRIMARY KEY,
      wallet TEXT NOT NULL,
      evidence_type TEXT NOT NULL DEFAULT 'rating',
      created_at TEXT NOT NULL
    )
  `).run();
}