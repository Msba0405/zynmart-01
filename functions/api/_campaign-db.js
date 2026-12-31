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
  const counterInfo = await db.prepare("PRAGMA table_info(campaign_counter)").all();
  const counterColumns = new Set((counterInfo.results || []).map(column => column.name));
  if (!counterColumns.has("next_assignee")) {
    await db.prepare("ALTER TABLE campaign_counter ADD COLUMN next_assignee TEXT NOT NULL DEFAULT 'A' CHECK (next_assignee IN ('A','F'))").run();
  }
  if (!counterColumns.has("total_count")) {
    await db.prepare("ALTER TABLE campaign_counter ADD COLUMN total_count INTEGER NOT NULL DEFAULT 0 CHECK (total_count >= 0)").run();
  }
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
  if (!columns.has("assigned_to")) {
    await db.prepare("ALTER TABLE campaign_participants ADD COLUMN assigned_to TEXT").run();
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
  await db.prepare(`
    CREATE TABLE IF NOT EXISTS campaign_telegram_outbox (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      wallet TEXT NOT NULL UNIQUE,
      participation_code TEXT NOT NULL UNIQUE,
      assigned_to TEXT NOT NULL CHECK (assigned_to IN ('A','F')),
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','sent')),
      attempts INTEGER NOT NULL DEFAULT 0,
      telegram_message_id INTEGER,
      last_error TEXT,
      created_at TEXT NOT NULL,
      sent_at TEXT
    )
  `).run();
}
