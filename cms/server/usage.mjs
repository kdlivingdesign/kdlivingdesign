import { audit, body, json, reject } from "./content.mjs";
import { providerReadings } from "./providers.mjs";

const names = {
  d1: "CMS database",
  r2: "CMS image storage",
  vercel: "Vercel",
  mongodb: "MongoDB",
  cloudinary: "Cloudinary",
};
async function config(db, key) {
  const row = await db.prepare("SELECT value FROM cms_config WHERE id=?").bind(key).first();
  return row ? JSON.parse(row.value) : {};
}
function validNumber(n) {
  return n === null || (typeof n === "number" && Number.isFinite(n) && n >= 0);
}
export async function usage(request, env, parts, user) {
  if (user.role === "Operator") reject("Permission denied.", 403);
  const db = env.DB,
    now = Date.now(),
    method = request.method;
  const cooldown = await config(db, "usage:refresh");
  if (method === "PATCH") {
    const id = parts[1],
      data = await body(request);
    if (!Object.hasOwn(names, id) || !data || !validNumber(data.limit))
      reject("Invalid monitoring limit.");
    const update = { limit: data.limit };
    if (id === "vercel") {
      if (
        (data.used !== undefined && !validNumber(data.used)) ||
        (data.allowance !== undefined && !validNumber(data.allowance))
      )
        reject("Invalid reading.");
      for (const key of ["used", "allowance", "period"])
        if (data[key] !== undefined)
          update[key] = key === "period" ? String(data[key]).slice(0, 100) : data[key];
      if ("used" in update) update.readAt = now;
    }
    await db.batch([
      db
        .prepare(
          "INSERT INTO cms_config VALUES(?,?) ON CONFLICT(id) DO UPDATE SET value=json_patch(value,excluded.value)",
        )
        .bind("usage:" + id, JSON.stringify(update)),
      audit(db, user, "update usage", id),
    ]);
  } else if (method === "POST" && parts[1] === "refresh") {
    const lock = await db
      .prepare(
        "INSERT INTO cms_config VALUES('usage:refresh',?) ON CONFLICT(id) DO UPDATE SET value=excluded.value WHERE CAST(value AS INTEGER)<=?",
      )
      .bind(String(now + 10000), now)
      .run();
    if (!lock.meta.changes)
      return json({ error: "Please wait before refreshing.", nextRefreshAt: cooldown }, 429);
  } else if (method !== "GET") reject("Method not allowed.", 405);
  let sample = await config(db, "usage:sample");
  if (!sample.at || method === "POST" || now - sample.at > 300000) {
    const images = await db.prepare("SELECT coalesce(sum(size),0) AS bytes FROM cms_media").all();
    const external = await providerReadings(env, sample.external, now);
    sample = {
      at: now,
      r2: images.results[0].bytes,
      d1: images.meta?.size_after ?? db.storedBytes?.() ?? null,
      external,
    };
    await db
      .prepare(
        "INSERT INTO cms_config VALUES('usage:sample',?) ON CONFLICT(id) DO UPDATE SET value=excluded.value",
      )
      .bind(JSON.stringify(sample))
      .run();
  }
  const providers = await Promise.all(
    Object.entries(names).map(async ([id, name]) => {
      const saved = await config(db, "usage:" + id),
        actual = id === "r2" || id === "d1";
      const remote = sample.external?.[id],
        used = actual ? sample[id] : (remote?.used ?? saved.used ?? null),
        allowance = remote?.allowance ?? saved.allowance ?? null;
      return {
        id,
        name,
        source: actual
          ? "CMS storage"
          : remote?.source || (saved.readAt ? "Manual reading" : "Not connected"),
        readAt: actual ? sample.at : (remote?.readAt ?? saved.readAt ?? null),
        period: remote?.period ?? saved.period ?? null,
        used,
        allowance,
        remaining: used !== null && allowance !== null ? Math.max(0, allowance - used) : null,
        limit: saved.limit ?? null,
        unit: id === "vercel" ? "GB" : id === "cloudinary" ? "credits" : "bytes",
      };
    }),
  );
  return json({ providers, nextRefreshAt: method === "POST" ? now + 10000 : Number(cooldown) || 0 });
}
