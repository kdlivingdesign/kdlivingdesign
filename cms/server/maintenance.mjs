import { cleanIdentity } from "./identity.mjs";

const checked = new WeakMap(),
  hour = 3600000;

// The database lease coordinates workers. Public requests also run catch-up so
// expiry continues while the showroom is open but staff are signed out.
export async function retain(env, now = Date.now()) {
  const db = env.DB;
  if ((checked.get(db) ?? 0) > now - hour) return;
  checked.set(db, now);
  try {
    const lease = await db
      .prepare(
        "INSERT INTO cms_config(id,value) VALUES('retention',?) ON CONFLICT(id) DO UPDATE SET value=excluded.value WHERE CAST(value AS INTEGER)<?",
      )
      .bind(String(now), now - hour)
      .run();
    if (!lease.meta.changes) return;
    try {
      await cleanIdentity(env, now);
      await db.batch([
        db
          .prepare("DELETE FROM cms_records WHERE deleted_at IS NOT NULL AND deleted_at<=?")
          .bind(now - 30 * 24 * hour),
        db.prepare("DELETE FROM cms_logs WHERE at<=(unixepoch()-31536000)*1000"),
      ]);
    } catch (error) {
      await db
        .prepare("DELETE FROM cms_config WHERE id='retention' AND value=?")
        .bind(String(now))
        .run();
      throw error;
    }
  } catch (error) {
    checked.delete(db);
    throw error;
  }
}
