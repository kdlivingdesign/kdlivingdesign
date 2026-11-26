const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const TRASH_LIFETIME = 30 * DAY;
const PASSWORD_ROUNDS = 100_000; // Supported Web Crypto PBKDF2 work factor on Workers.
const roles = new Set(["Dev", "Admin", "Operator"]);
const userColumns = "id,username,display_name,role,photo,version,created_at,updated_at,deleted_at";
const encoder = new TextEncoder();

function json(data, status = 200, headers = {}) {
  return Response.json(data, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

function fail(status, code, error) {
  throw json({ code, error }, status);
}

export function checkOrigin(request) {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return;
  if (request.headers.get("Origin") !== new URL(request.url).origin) {
    fail(403, "origin", "This action must come from the CMS.");
  }
}

async function bodyOf(request) {
  if (request.headers.get("Content-Type")?.split(";")[0].trim() !== "application/json") {
    fail(415, "json", "Send this form as JSON.");
  }
  if (Number(request.headers.get("Content-Length")) > 16_384)
    fail(413, "size", "The form is too large.");
  const reader = request.body?.getReader();
  if (!reader) fail(400, "json", "The form could not be read.");
  const chunks = [];
  let size = 0;
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 16_384) {
      await reader.cancel();
      fail(413, "size", "The form is too large.");
    }
    chunks.push(value);
  }
  let data;
  try {
    data = JSON.parse(await new Blob(chunks).text());
  } catch {
    /* Handled below. */
  }
  if (!data || Array.isArray(data) || typeof data !== "object")
    fail(400, "json", "The form could not be read.");
  return data;
}

function pickCookie(request, name) {
  return (
    (request.headers.get("Cookie") || "")
      .split(";")
      .map((value) => value.trim())
      .find((value) => value.startsWith(name + "="))
      ?.slice(name.length + 1) || ""
  );
}

function cookieName(request, type) {
  return (new URL(request.url).protocol === "https:" ? "__Host-" : "") + "kd_cms_" + type;
}

function cookie(request, type, value, seconds) {
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  return (
    cookieName(request, type) +
    "=" +
    value +
    "; Path=/; HttpOnly; SameSite=Strict; Max-Age=" +
    seconds +
    secure
  );
}

function randomToken() {
  return hex(crypto.getRandomValues(new Uint8Array(32)));
}

function hex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function digest(value) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value))));
}

function validPassword(value) {
  return typeof value === "string" && Array.from(value).length >= 12 && value.length <= 128;
}

async function derivePassword(password, salt, iterations) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, [
    "deriveBits",
  ]);
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt: encoder.encode(salt),
      iterations,
    },
    key,
    256,
  );
  return hex(new Uint8Array(bits));
}

async function hashPassword(password) {
  const salt = randomToken();
  return [PASSWORD_ROUNDS, salt, await derivePassword(password, salt, PASSWORD_ROUNDS)].join("$");
}

async function verifyPassword(password, encoded) {
  // Unknown accounts incur the same key derivation as registered accounts.
  const [rounds, salt, expected] = encoded?.split("$") || [
    String(PASSWORD_ROUNDS),
    "unknown-account",
    "0".repeat(64),
  ];
  const actual = await derivePassword(password, salt, Number(rounds));
  let difference = actual.length ^ expected.length;
  for (let i = 0; i < actual.length; i++) difference |= actual.charCodeAt(i) ^ expected.charCodeAt(i);
  return Boolean(encoded) && difference === 0;
}

function publicUser(row) {
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    role: row.role,
    photo: row.photo,
    version: row.version,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    deletedAt: row.deleted_at,
    expiresAt: row.deleted_at == null ? null : row.deleted_at + TRASH_LIFETIME,
  };
}

function normalizedName(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

function validName(name) {
  return /^[a-z0-9][a-z0-9._-]{2,39}$/.test(name);
}

function audit(db, at, actor, action, target) {
  return db
    .prepare("INSERT INTO cms_logs (id,at,actor,action,target) SELECT ?,?,?,?,? WHERE changes()>0")
    .bind(crypto.randomUUID(), at, actor, action, target);
}

async function provision(env, now) {
  if (!validPassword(env.CMS_BOOTSTRAP_PASSWORD)) return;
  if (await env.DB.prepare("SELECT id FROM cms_identity_state WHERE id=1").first()) return;
  const hash = await hashPassword(env.CMS_BOOTSTRAP_PASSWORD);
  const db = env.DB;
  await db.batch([
    db
      .prepare(
        `INSERT OR IGNORE INTO cms_users (id,username,display_name,role,password_hash,created_at,updated_at)
      SELECT ?,'dev','Developer','Dev',?,?,? WHERE NOT EXISTS (SELECT 1 FROM cms_identity_state WHERE id=1)`,
      )
      .bind(crypto.randomUUID(), hash, now, now),
    audit(db, now, "system", "account.provision", "dev"),
    db
      .prepare(
        "INSERT OR IGNORE INTO cms_identity_state (id,provisioned_at) SELECT 1,? WHERE EXISTS (SELECT 1 FROM cms_users WHERE username='dev' AND role='Dev' AND deleted_at IS NULL)",
      )
      .bind(now),
  ]);
}

async function limit(db, scope, ceiling, window, now) {
  const key = await digest(scope);
  const row = await db
    .prepare(
      `INSERT INTO cms_login_limits (key,count,expires_at) VALUES (?,1,?)
    ON CONFLICT(key) DO UPDATE SET count=CASE WHEN expires_at<=? THEN 1 ELSE count+1 END,
    expires_at=CASE WHEN expires_at<=? THEN excluded.expires_at ELSE expires_at END
    RETURNING count,expires_at`,
    )
    .bind(key, now + window, now, now)
    .first();
  if (row.count > ceiling) {
    throw json({ code: "rate_limit", error: "Too many attempts. Please try again later." }, 429, {
      "Retry-After": String(Math.max(1, Math.ceil((row.expires_at - now) / 1000))),
    });
  }
}

function network(request) {
  // Set by the hosting edge. Untrusted forwarding chains are never used for rate limits.
  return request.headers.get("CF-Connecting-IP") || "local";
}

function puzzleNumber(min, max) {
  const value = crypto.getRandomValues(new Uint32Array(1))[0];
  return min + (value % (max - min + 1));
}

// A transparent raster places the alignment target on the showroom image without
// returning the expected slider position as a form value or markup attribute.
async function puzzleOverlay(percent) {
  const w = 240,
    h = 80;
  const line = w * 4 + 1;
  const pixels = new Uint8Array(line * h);
  const middle = Math.round(((w - 1) * percent) / 100);
  for (let y = 18; y <= 62; y++) {
    for (let x = middle - 12; x <= middle + 12; x++) {
      const edge = Math.min(y - 18, 62 - y, x - middle + 12, middle + 12 - x);
      const pos = y * line + 1 + x * 4;
      const shade = edge === 1 || edge === 2 ? 255 : 32;
      pixels.set([shade, shade, shade, edge <= 2 ? 255 : 125], pos);
    }
  }
  const sizes = new Uint8Array(13);
  new DataView(sizes.buffer).setUint32(0, w);
  new DataView(sizes.buffer).setUint32(4, h);
  sizes.set([8, 6], 8);
  function chunk(type, bytes) {
    const buffer = new Uint8Array(bytes.length + 12);
    const view = new DataView(buffer.buffer);
    view.setUint32(0, bytes.length);
    buffer.set(encoder.encode(type), 4);
    buffer.set(bytes, 8);
    let crc = -1;
    for (const byte of buffer.subarray(4, bytes.length + 8)) {
      crc ^= byte;
      for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    view.setUint32(bytes.length + 8, ~crc);
    return buffer;
  }
  const stream = new Blob([pixels]).stream().pipeThrough(new CompressionStream("deflate"));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  const png = await new Blob([
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", sizes),
    chunk("IDAT", bytes),
    chunk("IEND", new Uint8Array()),
  ]).arrayBuffer();
  return "data:image/png;base64," + btoa(String.fromCharCode(...new Uint8Array(png)));
}

async function issueChallenge(request, env, data, now) {
  const username = normalizedName(data.username);
  if (!validName(username)) fail(400, "username", "Enter your username first (3–40 characters).");
  const ip = network(request);
  await limit(env.DB, "puzzle|" + ip, 60, 10 * MINUTE, now);
  const id = crypto.randomUUID();
  const token = randomToken();
  const target = puzzleNumber(15, 85);
  const a = puzzleNumber(2, 12),
    b = puzzleNumber(2, 12);
  const binding = await digest([token, ip, username].join("|"));
  const overlay = await puzzleOverlay(target);
  await env.DB.prepare(
    "INSERT INTO cms_challenges (id,binding,slider,alternative,expires_at) VALUES (?,?,?,?,?)",
  )
    .bind(id, binding, target, a + b, now + 3 * MINUTE)
    .run();
  return json(
    { id, image: "/assets/previews/showroom-media-consoles-384.webp", overlay, question: a + " + " + b },
    200,
    {
      "Set-Cookie": cookie(request, "attempt", token, 180),
    },
  );
}

async function login(request, env, data, now) {
  const username = normalizedName(data.username);
  const ip = network(request);
  await limit(env.DB, "login-ip|" + ip, 48, 15 * MINUTE, now);
  if (!validName(username)) fail(401, "credentials", "The username or password is incorrect.");
  const token = pickCookie(request, cookieName(request, "attempt"));
  const binding = await digest([token, ip, username].join("|"));
  const challenge = await env.DB.prepare(
    "DELETE FROM cms_challenges WHERE id=? AND binding=? RETURNING slider,alternative,expires_at",
  )
    .bind(typeof data.id === "string" ? data.id : "", binding)
    .first();
  const answer =
    typeof data.answer === "number" ||
    (typeof data.answer === "string" && /^\d{1,3}$/.test(data.answer.trim()))
      ? Number(data.answer)
      : NaN;
  const correct =
    challenge &&
    Number.isInteger(answer) &&
    ((data.mode === "slider" && Math.abs(answer - challenge.slider) <= 4) ||
      (data.mode === "text" && answer === challenge.alternative));
  if (!correct || challenge.expires_at <= now)
    fail(400, "challenge", "Verification expired or the answer was incorrect. Try a new challenge.");
  await limit(env.DB, "login-name|" + username, 24, 15 * MINUTE, now);
  await limit(env.DB, "login-pair|" + ip + "|" + username, 8, 10 * MINUTE, now);
  if (username === "dev") await provision(env, now);
  const db = env.DB;
  const row = await db
    .prepare("SELECT * FROM cms_users WHERE username=? AND deleted_at IS NULL")
    .bind(username)
    .first();
  if (
    typeof data.password !== "string" ||
    data.password.length > 128 ||
    !(await verifyPassword(data.password, row?.password_hash))
  ) {
    fail(401, "credentials", "The username or password is incorrect.");
  }
  const session = randomToken();
  // A concurrent reset, demotion or removal invalidates this credential check.
  const result = await db.batch([
    db
      .prepare(
        `INSERT INTO cms_sessions (token_hash,user_id,session_version,expires_at)
      SELECT ?,id,session_version,? FROM cms_users WHERE id=? AND session_version=? AND deleted_at IS NULL`,
      )
      .bind(await digest(session), now + 12 * 60 * MINUTE, row.id, row.session_version),
    audit(db, now, row.username, "account.signin", row.username),
  ]);
  if (!result[0].meta.changes) fail(409, "conflict", "Your account changed. Sign in again.");
  const response = json({ user: publicUser(row) });
  response.headers.append("Set-Cookie", cookie(request, "session", session, 12 * 60 * 60));
  response.headers.append("Set-Cookie", cookie(request, "attempt", "", 0));
  return response;
}

async function sessionRow(request, env) {
  const token = pickCookie(request, cookieName(request, "session"));
  if (!/^[0-9a-f]{64}$/.test(token)) return null;
  const key = await digest(token);
  return env.DB.prepare(
    `SELECT u.*,s.token_hash FROM cms_sessions s JOIN cms_users u ON u.id=s.user_id
    WHERE s.token_hash=? AND s.expires_at>? AND s.session_version=u.session_version AND u.deleted_at IS NULL`,
  )
    .bind(key, Date.now())
    .first();
}

export async function requireUser(request, env) {
  const row = await sessionRow(request, env);
  if (!row) fail(401, "session", "Please sign in to continue.");
  return publicUser(row);
}

function profileValues(data, existing) {
  const displayName = data.displayName ?? existing?.display_name ?? data.username;
  if (
    typeof displayName !== "string" ||
    !displayName.trim() ||
    displayName.trim().length > 80 ||
    /[\u0000-\u001F\u007F]/.test(displayName)
  ) {
    fail(400, "display_name", "Enter a display name of 1–80 characters.");
  }
  const role = data.role ?? existing?.role;
  if (!roles.has(role)) fail(400, "role", "Choose a valid role.");
  const photo = data.photo ?? existing?.photo ?? "";
  if (
    typeof photo !== "string" ||
    (photo && !/^\/cms-media\/[a-f0-9-]{36}\.(webp|png|jpg|gif)$/.test(photo))
  ) {
    fail(400, "photo", "Choose a profile photo from the site media library.");
  }
  return { displayName: displayName.trim(), role, photo };
}

function checkPassword(password) {
  if (!validPassword(password)) fail(400, "password", "Use a password with 12–128 characters.");
}

// Recheck the actor's session inside the transaction, after any password work.
const authorizedActor = `EXISTS (SELECT 1 FROM cms_users a JOIN cms_sessions s ON a.id=s.user_id
  WHERE s.token_hash=? AND s.expires_at>? AND a.role=? AND a.deleted_at IS NULL AND s.session_version=a.session_version)`;
const availablePhoto = `(?='' OR EXISTS (SELECT 1 FROM cms_media WHERE url=? AND
  (state='saved' OR (state='staged' AND owner=?))))`;
const anotherDev =
  "EXISTS (SELECT 1 FROM cms_users other WHERE other.role='Dev' AND other.deleted_at IS NULL AND other.id<>cms_users.id)";

async function mutateAccount(db, statement, actor, action, target, now) {
  const result = await db.batch([statement, audit(db, now, actor.username, action, target)]);
  if (!result[0].meta.changes) {
    fail(
      409,
      "conflict",
      "The account changed, the username is in use, or this action would remove the last developer. Refresh and try again.",
    );
  }
}

async function accounts(request, env, path, actor, now) {
  const db = env.DB;
  if (actor.role === "Operator")
    fail(403, "permission", "You do not have permission to manage accounts.");
  const liveActor = [actor.token_hash, now, actor.role];
  if (request.method === "GET" && (path.length === 0 || (path.length === 1 && path[0] === "trash"))) {
    const where = path.length ? "deleted_at IS NOT NULL" : "deleted_at IS NULL";
    const results = await db
      .prepare(
        "SELECT " +
          userColumns +
          " FROM cms_users WHERE " +
          where +
          " AND (?='Dev' OR role<>'Dev') ORDER BY username COLLATE NOCASE,id",
      )
      .bind(actor.role)
      .all();
    return json({ users: results.results.map(publicUser) });
  }
  if (path.length > 2 || request.method === "GET")
    fail(404, "route", "This account action could not be found.");
  const data = await bodyOf(request);
  if (!path.length && request.method === "POST") {
    const username = normalizedName(data.username);
    if (!validName(username))
      fail(
        400,
        "username",
        "Use 3–40 letters, numbers, dots, underscores or hyphens. Start with a letter or number.",
      );
    const { displayName, role, photo } = profileValues(data);
    if (role === "Dev" && actor.role !== "Dev")
      fail(403, "permission", "Only a developer can assign this role.");
    checkPassword(data.password);
    const id = crypto.randomUUID();
    const hash = await hashPassword(data.password);
    await mutateAccount(
      db,
      db
        .prepare(
          `INSERT OR IGNORE INTO cms_users
      (id,username,display_name,role,photo,password_hash,created_at,updated_at)
      SELECT ?,?,?,?,?,?,?,? WHERE ` +
            authorizedActor +
            " AND " +
            availablePhoto,
        )
        .bind(
          id,
          username,
          displayName,
          role,
          photo,
          hash,
          now,
          now,
          ...liveActor,
          photo,
          photo,
          actor.id,
        ),
      actor,
      "account.create",
      username,
      now,
    );
    return json(
      {
        user: publicUser(
          await db
            .prepare("SELECT " + userColumns + " FROM cms_users WHERE id=?")
            .bind(id)
            .first(),
        ),
      },
      201,
    );
  }
  if (!path.length) fail(405, "method", "This account action is unavailable.");
  const [id, action = ""] = path;
  const target = await db
    .prepare("SELECT " + userColumns + " FROM cms_users WHERE id=?")
    .bind(id)
    .first();
  if (!target || (target.role === "Dev" && actor.role !== "Dev"))
    fail(404, "account", "This account could not be found.");
  if (!Number.isSafeInteger(data.version) || data.version !== target.version)
    fail(409, "conflict", "This account changed. Refresh before saving.");
  if ("username" in data && data.username !== target.username)
    fail(400, "username", "Usernames cannot change.");
  const checked = "id=? AND version=? AND " + authorizedActor;
  const args = [id, target.version, ...liveActor];
  let statement;
  let event;
  if (target.deleted_at !== null) {
    if (request.method === "POST" && action === "restore") {
      if (target.deleted_at + TRASH_LIFETIME <= now)
        fail(410, "expired", "The recovery period for this account has ended.");
      statement = db
        .prepare(
          `UPDATE OR IGNORE cms_users SET deleted_at=NULL,updated_at=?,version=version+1,session_version=session_version+1
        WHERE deleted_at>? AND ` + checked,
        )
        .bind(now, now - TRASH_LIFETIME, ...args);
      event = "account.restore";
    } else if (request.method === "DELETE" && action === "permanent") {
      if (actor.id === id) fail(403, "self_delete", "You cannot remove your own account.");
      statement = db
        .prepare("DELETE FROM cms_users WHERE deleted_at IS NOT NULL AND " + checked)
        .bind(...args);
      event = "account.purge";
    } else fail(404, "account", "This account is in Trash.");
  } else if (!action && request.method === "PATCH") {
    const { displayName, role, photo } = profileValues(data, target);
    if (role === "Dev" && actor.role !== "Dev")
      fail(403, "permission", "Only a developer can assign this role.");
    statement = db
      .prepare(
        `UPDATE cms_users SET display_name=?,role=?,photo=?,updated_at=?,version=version+1,
      session_version=session_version+CASE WHEN role<>? THEN 1 ELSE 0 END
      WHERE (role<>'Dev' OR ?='Dev' OR ` +
          anotherDev +
          ") AND " +
          checked +
          " AND " +
          availablePhoto,
      )
      .bind(displayName, role, photo, now, role, role, ...args, photo, photo, actor.id);
    event = "account.edit";
  } else if (request.method === "POST" && action === "reset") {
    checkPassword(data.password);
    statement = db
      .prepare(
        `UPDATE cms_users SET password_hash=?,updated_at=?,version=version+1,session_version=session_version+1
      WHERE ` + checked,
      )
      .bind(await hashPassword(data.password), now, ...args);
    event = "account.reset_password";
  } else if (!action && request.method === "DELETE") {
    if (actor.id === id) fail(403, "self_delete", "You cannot remove your own account.");
    statement = db
      .prepare(
        `UPDATE cms_users SET deleted_at=?,updated_at=?,version=version+1,session_version=session_version+1
      WHERE (role<>'Dev' OR ` +
          anotherDev +
          ") AND " +
          checked,
      )
      .bind(now, now, ...args);
    event = "account.trash";
  } else fail(405, "method", "This account action is unavailable.");
  await mutateAccount(db, statement, actor, event, target.username, now);
  return json({ ok: true });
}

export async function handleIdentity(request, env, parts) {
  if (!["auth", "me", "users"].includes(parts[0])) return null;
  try {
    checkOrigin(request);
    const now = Date.now();
    if (parts[0] === "auth" && parts.length === 2 && request.method === "POST") {
      if (parts[1] === "challenge")
        return await issueChallenge(request, env, await bodyOf(request), now);
      if (parts[1] === "login") return await login(request, env, await bodyOf(request), now);
      if (parts[1] === "logout") {
        const actor = await sessionRow(request, env);
        if (actor) {
          await env.DB.batch([
            env.DB.prepare("DELETE FROM cms_sessions WHERE token_hash=?").bind(actor.token_hash),
            audit(env.DB, now, actor.username, "account.signout", actor.username),
          ]);
        }
        return json({ ok: true }, 200, { "Set-Cookie": cookie(request, "session", "", 0) });
      }
    }
    if (parts[0] === "me" && parts.length === 1 && request.method === "GET") {
      return json({ user: await requireUser(request, env) });
    }
    if (parts[0] === "users") {
      const actor = await sessionRow(request, env);
      if (!actor) fail(401, "session", "Please sign in to continue.");
      return await accounts(request, env, parts.slice(1), actor, now);
    }
    fail(404, "route", "This sign-in action could not be found.");
  } catch (error) {
    if (error instanceof Response) return error;
    throw error;
  }
}

export async function cleanIdentity(env, now = Date.now()) {
  const db = env.DB;
  await db.batch([
    db
      .prepare(
        "DELETE FROM cms_sessions WHERE expires_at<=? OR NOT EXISTS (SELECT 1 FROM cms_users u WHERE u.id=user_id AND u.session_version=cms_sessions.session_version AND u.deleted_at IS NULL)",
      )
      .bind(now),
    db.prepare("DELETE FROM cms_challenges WHERE expires_at<=?").bind(now),
    db.prepare("DELETE FROM cms_login_limits WHERE expires_at<=?").bind(now),
    db
      .prepare("DELETE FROM cms_users WHERE deleted_at IS NOT NULL AND deleted_at<=?")
      .bind(now - TRASH_LIFETIME),
  ]);
}
