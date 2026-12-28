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
}
