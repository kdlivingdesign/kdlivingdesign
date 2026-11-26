import { seeds, validateContent } from "./content-model.mjs";

export const kinds = ["products", "projects", "slides", "settings", "pages"];
export const day = 86400000;
export const json = (value, status = 200) =>
  Response.json(value, {
    status,
    headers: { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" },
  });
export function storageUnavailable() {
  return json({ error: "CMS storage is not configured for this deployment.", code: "CMS_STORAGE_UNAVAILABLE" }, 503);
}
export function reject(message, status = 400) {
  throw json({ error: message }, status);
}
export async function body(request) {
  const reader = request.body?.getReader();
  if (!reader) reject("Missing request body.");
  let bytes = 0;
  const chunks = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > 1800000) {
      await reader.cancel();
      reject("Content is too large.", 413);
    }
    chunks.push(value);
  }
  try {
    return JSON.parse(await new Blob(chunks).text());
  } catch {
    reject("Invalid JSON.");
  }
}
export function audit(db, user, action, target, at = Date.now()) {
  return db
    .prepare("INSERT INTO cms_logs(id,at,actor,action,target) VALUES(?,?,?,?,?)")
    .bind(crypto.randomUUID(), at, user.username, action, target);
}
function kindCheck(kind) {
  if (!kinds.includes(kind)) reject("Unknown collection.", 404);
}

// Untouched sections use the original catalog. An intentionally empty published
// section has a revision row, so removing its last item cannot reseed it.
export async function readSection(env, kind) {
  kindCheck(kind);
  const bundled = () => ({ revision: 0, items: structuredClone(seeds[kind]).map((row) => ({ ...row, version: 0 })) });
  if (env === null) return bundled();
  const result = await env.DB.batch([
    env.DB.prepare("SELECT revision FROM cms_sections WHERE kind=?").bind(kind),
    env.DB.prepare(
      "SELECT id,data,version FROM cms_records WHERE kind=? AND deleted_at IS NULL ORDER BY position,id",
    ).bind(kind),
  ]);
  if (!result[0].results.length) return bundled();
  return {
    revision: result[0].results[0].revision,
    items: result[1].results.map((row) => ({ ...row, data: JSON.parse(row.data) })),
  };
}
// Store only the public projection. Admin reads retain their independent, editable results.
const bundledItems = new Map();
const databaseItems = new WeakMap();

function freezePublicData(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    for (const child of Object.values(value)) freezePublicData(child);
    Object.freeze(value);
  }
  return value;
}

function publicItems(rows) {
  return freezePublicData(rows.map(({ id, data }) => ({ ...data, id })));
}

function bundledPublicItems(kind) {
  if (!bundledItems.has(kind)) bundledItems.set(kind, publicItems(structuredClone(seeds[kind])));
  return bundledItems.get(kind);
}

export async function readPublishedItems(env, kind) {
  kindCheck(kind);
  if (env === null) return bundledPublicItems(kind);

  const db = env.DB;
  const revision = await db.prepare("SELECT revision FROM cms_sections WHERE kind=?").bind(kind).first("revision");
  if (revision === null) return bundledPublicItems(kind);

  let sections = databaseItems.get(db);
  if (!sections) {
    sections = new Map();
    databaseItems.set(db, sections);
  }
  const cached = sections.get(kind);
  if (cached?.revision === revision) return cached.items;

  // A publish can land after the check. The atomic read supplies the revision
  // belonging to these rows. Concurrent requests can finish out of order.
  const section = await readSection(env, kind);
  const latest = sections.get(kind);
  if (latest && latest !== cached && latest.revision >= section.revision) return latest.items;

  const items = publicItems(section.items);
  sections.set(kind, { revision: section.revision, items });
  return items;
}

function mediaLinks(value, urls = new Set()) {
  if (typeof value === "string" && value.startsWith("/cms-media/")) urls.add(value);
  else if (value && typeof value === "object")
    Object.values(value).forEach((item) => mediaLinks(item, urls));
  return urls;
}
export async function saveSection(env, kind, input, user) {
  kindCheck(kind);
  if (
    !input ||
    !Number.isSafeInteger(input.revision) ||
    input.revision < 0 ||
    !Array.isArray(input.items) ||
    input.items.length > 250
  )
    reject("Invalid collection.");
  try {
    validateContent(kind, input.items);
  } catch (e) {
    reject(e.message);
  }
  const before = await readSection(env, kind);
  if (before.revision !== input.revision)
    reject("This collection changed. Reload the latest version before saving.", 409);
  const db = env.DB,
    now = Date.now(),
    token = crypto.randomUUID();
  const guard = "EXISTS(SELECT 1 FROM cms_sections WHERE kind=? AND token=?)";
  const previous = new Map(before.items.map((row) => [row.id, row]));
  const current = new Set(input.items.map((row) => row.id));
  const statements = [
    db
      .prepare(
        "INSERT INTO cms_sections(kind,revision,token) VALUES(?,1,?) ON CONFLICT(kind) DO UPDATE SET revision=revision+1,token=excluded.token WHERE revision=?",
      )
      .bind(kind, token, input.revision),
  ];
  // A removed ID stays reserved throughout its recovery period.
  const reserved = await db
    .prepare("SELECT id FROM cms_records WHERE kind=? AND deleted_at IS NOT NULL")
    .bind(kind)
    .all();
  if (reserved.results.some((row) => current.has(row.id)))
    reject("An item with that address is in Trash. Restore it first.", 409);
  const media = mediaLinks(input.items);
  for (const url of media) {
    const row = await db.prepare("SELECT state,owner FROM cms_media WHERE url=?").bind(url).first();
    if (!row || row.state === "removing" || (row.state === "staged" && row.owner !== user.id))
      reject("An uploaded image is unavailable. Select it again.", 409);
    statements.push(
      db
        .prepare("UPDATE cms_media SET state='saved' WHERE url=? AND state!='removing' AND " + guard)
        .bind(url, kind, token),
    );
  }
  for (const [pos, row] of input.items.entries()) {
    const serialized = JSON.stringify(row.data);
    const prior = previous.get(row.id);
    if (
      before.revision &&
      prior &&
      JSON.stringify(prior.data) === serialized &&
      before.items[pos]?.id === row.id
    )
      continue;
    statements.push(
      db
        .prepare(
          "INSERT INTO cms_records(kind,id,data,position,version) SELECT ?,?,?,?,1 WHERE " +
            guard +
            " ON CONFLICT(kind,id) DO UPDATE SET data=excluded.data,position=excluded.position,version=version+1 WHERE deleted_at IS NULL",
        )
        .bind(kind, row.id, serialized, pos, kind, token),
    );
  }
  for (const [pos, prior] of before.items.entries()) {
    if (current.has(prior.id)) continue;
    statements.push(
      db
        .prepare(
          "INSERT INTO cms_records(kind,id,data,position,version,deleted_at) SELECT ?,?,?,?,1,? WHERE " +
            guard +
            " ON CONFLICT(kind,id) DO UPDATE SET deleted_at=excluded.deleted_at,version=version+1",
        )
        .bind(kind, prior.id, JSON.stringify(prior.data), pos, now, kind, token),
    );
  }
  statements.push(
    db
      .prepare("INSERT INTO cms_logs SELECT ?,?,?,?,? WHERE " + guard)
      .bind(crypto.randomUUID(), now, user.username, "publish", kind, kind, token),
  );
  const results = await db.batch(statements);
  if (!results[0].meta.changes)
    reject("Another editor published changes first. Reload this collection.", 409);
  return readSection(env, kind);
}
export function recordTitle(data, id) {
  const title = data.name || data.title || data.label || data.alt;
  return typeof title === "string" ? title : title?.th || title?.[1] || id;
}
export async function contentTrash(env) {
  const { results } = await env.DB.prepare(
    "SELECT kind,id,data,deleted_at FROM cms_records WHERE deleted_at IS NOT NULL ORDER BY deleted_at DESC",
  ).all();
  return results.map((row) => ({
    id: row.id,
    kind: row.kind,
    title: recordTitle(JSON.parse(row.data), row.id),
    deletedAt: row.deleted_at,
    expiresAt: row.deleted_at + 30 * day,
  }));
}
export async function trashAction(env, kind, id, action, user) {
  kindCheck(kind);
  const db = env.DB;
  const row = await db
    .prepare("SELECT deleted_at,data FROM cms_records WHERE kind=? AND id=? AND deleted_at IS NOT NULL")
    .bind(kind, id)
    .first();
  if (!row) reject("Item no longer in Trash.", 404);
  if (action === "purge" && user.role === "Operator") reject("Permission denied.", 403);
  if (!["purge", "restore"].includes(action)) reject("Unknown action.", 404);
  if (action === "restore" && row.deleted_at + 30 * day <= Date.now())
    reject("Recovery period expired.", 410);
  const before = await readSection(env, kind);
  if (action === "restore") {
    try {
      validateContent(kind, [...before.items, { id, data: JSON.parse(row.data) }]);
    } catch (e) {
      reject(e.message, 409);
    }
  }
  const token = crypto.randomUUID(),
    guard = "EXISTS(SELECT 1 FROM cms_sections WHERE kind=? AND token=?)";
  const results = await db.batch([
    db
      .prepare("UPDATE cms_sections SET revision=revision+1,token=? WHERE kind=? AND revision=?")
      .bind(token, kind, before.revision),
    db
      .prepare(
        (action === "purge"
          ? "DELETE FROM cms_records"
          : "UPDATE cms_records SET deleted_at=NULL, version=version+1") +
          " WHERE kind=? AND id=? AND deleted_at=? AND " +
          guard,
      )
      .bind(kind, id, row.deleted_at, kind, token),
    db
      .prepare("INSERT INTO cms_logs SELECT ?,?,?,?,? WHERE " + guard)
      .bind(crypto.randomUUID(), Date.now(), user.username, action, kind + "/" + id, kind, token),
  ]);
  if (!results[1].meta.changes) reject("This item changed. Reload Trash.", 409);
  return { ok: true };
}
