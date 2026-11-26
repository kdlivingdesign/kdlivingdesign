import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import { localDatabase } from "../cms/server/local.mjs";
import { cleanIdentity, handleIdentity } from "../cms/server/identity.mjs";

const origin = "https://test.invalid";
const freshPassword = () => randomBytes(22).toString("base64url");

function fixture(t) {
  const env = { DB: localDatabase(":memory:", "cms/server"), CMS_BOOTSTRAP_PASSWORD: freshPassword() };
  t.after(() => env.DB.close());
  async function api(method, resource, data, cookie = "", headers = {}) {
    const request = new Request(origin + "/api/cms/" + resource, {
      method,
      headers: { Origin: origin, Cookie: cookie, "Content-Type": "application/json", ...headers },
      body: data === undefined ? undefined : JSON.stringify(data),
    });
    const response = await handleIdentity(request, env, resource.split("/"));
    const cookies = response.headers.getSetCookie();
    return {
      status: response.status,
      body: await response.json(),
      cookies,
      cookie: cookies[0]?.split(";")[0],
      headers: response.headers,
    };
  }
  async function puzzle(username) {
    const issue = await api("POST", "auth/challenge", { username });
    assert.equal(issue.status, 200);
    const [a, b] = issue.body.question.split(" + ").map(Number);
    return {
      cookie: issue.cookie,
      data: { id: issue.body.id, username, mode: "text", answer: a + b },
      challenge: issue.body,
    };
  }
  async function signIn(username, password) {
    const { data, cookie } = await puzzle(username);
    return api("POST", "auth/login", { ...data, password }, cookie);
  }
  return { env, api, puzzle, signIn };
}

test("bootstrap is one-time, captcha requires the bound browser and username, sessions are server-side", async (t) => {
  const { env, api, puzzle, signIn } = fixture(t);
  assert.equal((await api("GET", "me")).status, 401);
  assert.equal(
    (await api("POST", "auth/challenge", { username: "dev" }, "", { Origin: "https://else.invalid" }))
      .status,
    403,
  );
  const { cookie, data, challenge } = await puzzle("dev");
  assert.equal("marker" in challenge, false);
  assert.equal(challenge.overlay.startsWith("data:image/png;base64,"), true);
  assert.ok((await readFile("public" + challenge.image)).byteLength > 100);
  data.password = env.CMS_BOOTSTRAP_PASSWORD;
  assert.equal((await api("POST", "auth/login", data)).status, 400);
  assert.equal((await api("POST", "auth/login", { ...data, username: "other" }, cookie)).status, 400);
  const login = await api("POST", "auth/login", data, cookie);
  assert.equal(login.status, 200);
  assert.match(login.cookies[0], /__Host-.*HttpOnly.*SameSite=Strict.*Secure/);
  assert.equal((await api("POST", "auth/login", data, cookie)).status, 400);
  assert.equal((await api("GET", "me", undefined, login.cookie)).body.user.role, "Dev");
  assert.equal(JSON.stringify(login.body).includes("password"), false);
  env.CMS_BOOTSTRAP_PASSWORD = freshPassword();
  assert.equal((await signIn("dev", env.CMS_BOOTSTRAP_PASSWORD)).status, 401);
  assert.equal((await signIn("dev", data.password)).status, 200);
  assert.equal((await api("POST", "auth/logout", {}, login.cookie)).status, 200);
  assert.equal((await api("GET", "me", undefined, login.cookie)).status, 401);
});

test("slider accepts its target and consumes wrong, correctly bound attempts", async (t) => {
  const { env, api, puzzle } = fixture(t);
  const first = await puzzle("dev");
  const { slider } = await env.DB.prepare("SELECT slider FROM cms_challenges WHERE id=?")
    .bind(first.data.id)
    .first();
  const data = { ...first.data, password: env.CMS_BOOTSTRAP_PASSWORD, mode: "slider", answer: 0 };
  assert.equal((await api("POST", "auth/login", data, first.cookie)).status, 400);
  assert.equal((await api("POST", "auth/login", { ...data, answer: slider }, first.cookie)).status, 400);
  const second = await puzzle("dev");
  const target = await env.DB.prepare("SELECT slider FROM cms_challenges WHERE id=?")
    .bind(second.data.id)
    .first("slider");
  assert.equal(
    (await api("POST", "auth/login", { ...data, id: second.data.id, answer: target }, second.cookie))
      .status,
    200,
  );
});

test("role boundaries, fresh versions and account recovery hold across account reuse and concurrent sessions", async (t) => {
  const { env, api, signIn } = fixture(t);
  const dev = await signIn("dev", env.CMS_BOOTSTRAP_PASSWORD);
  const d = dev.cookie,
    current = dev.body.user;
  assert.equal(
    (await api("DELETE", "users/" + current.id, { version: current.version }, d)).status,
    403,
  );
  assert.equal(
    (await api("PATCH", "users/" + current.id, { role: "Admin", version: current.version }, d)).status,
    409,
  );
  const password = freshPassword();
  async function create(username, role, cookie) {
    return api("POST", "users", { username, role, password, displayName: username }, cookie);
  }
  const admin = await create("editor", "Admin", d);
  const a = (await signIn("editor", password)).cookie;
  assert.equal(admin.status, 201);
  assert.equal((await create("another-dev", "Dev", a)).status, 403);
  assert.equal(
    (await api("GET", "users", undefined, a)).body.users.some((u) => u.role === "Dev"),
    false,
  );
  assert.equal(
    (await api("POST", "users/" + current.id + "/reset", { password, version: 1 }, a)).status,
    404,
  );
  const operator = (await create("operator", "Operator", a)).body.user;
  const o = (await signIn("operator", password)).cookie;
  assert.equal((await api("GET", "users", undefined, o)).status, 403);
  const path = "users/" + operator.id;
  assert.equal((await api("PATCH", path, { version: 1, username: "renamed" }, a)).status, 400);
  assert.equal(
    (await api("PATCH", path, { version: 1, photo: "//unsafe.invalid/image" }, a)).status,
    400,
  );
  assert.equal((await api("PATCH", path, { version: 1, role: "Admin" }, a)).status, 200);
  assert.equal((await api("GET", "me", undefined, o)).status, 401);
  assert.equal((await api("PATCH", path, { version: 1, displayName: "Stale" }, a)).status, 409);
  const fresh = (await signIn("operator", password)).cookie;
  const changed = freshPassword();
  assert.equal((await api("POST", path + "/reset", { version: 2, password: changed }, a)).status, 200);
  assert.equal((await api("GET", "me", undefined, fresh)).status, 401);
  const last = (await signIn("operator", changed)).cookie;
  assert.equal((await api("DELETE", path, { version: 3 }, a)).status, 200);
  assert.equal((await api("GET", "me", undefined, last)).status, 401);
  const trashed = (await api("GET", "users/trash", undefined, a)).body.users[0];
  assert.equal(trashed.expiresAt - trashed.deletedAt, 30 * 86400000);
  const replacement = (await create("operator", "Operator", a)).body.user;
  assert.equal((await api("POST", path + "/restore", { version: 4 }, a)).status, 409);
  assert.equal((await api("DELETE", "users/" + replacement.id, { version: 1 }, a)).status, 200);
  assert.equal((await api("POST", path + "/restore", { version: 4 }, a)).status, 200);
  assert.equal((await api("GET", "me", undefined, last)).status, 401);
  assert.equal(
    (await api("DELETE", "users/" + replacement.id + "/permanent", { version: 2 }, a)).status,
    200,
  );
  const logs = (await env.DB.prepare("SELECT * FROM cms_logs").all()).results;
  assert.ok(logs.some((row) => row.action === "account.purge"));
  assert.equal(JSON.stringify(logs).includes(password), false);
});

test("short-lived challenges, account throttling, and automatic retention", async (t) => {
  const { env, api, puzzle, signIn } = fixture(t);
  const { data, cookie } = await puzzle("dev");
  await env.DB.prepare("UPDATE cms_challenges SET expires_at=0 WHERE id=?").bind(data.id).run();
  assert.equal(
    (await api("POST", "auth/login", { ...data, password: env.CMS_BOOTSTRAP_PASSWORD }, cookie)).status,
    400,
  );
  const dev = await signIn("dev", env.CMS_BOOTSTRAP_PASSWORD);
  const user = (
    await api(
      "POST",
      "users",
      { username: "past", role: "Operator", password: freshPassword() },
      dev.cookie,
    )
  ).body.user;
  await api("DELETE", "users/" + user.id, { version: 1 }, dev.cookie);
  await env.DB.prepare("UPDATE cms_users SET deleted_at=1 WHERE id=?").bind(user.id).run();
  assert.equal(
    (await api("POST", "users/" + user.id + "/restore", { version: 2 }, dev.cookie)).status,
    410,
  );
  await cleanIdentity(env);
  assert.equal((await api("GET", "users/trash", undefined, dev.cookie)).body.users.length, 0);
  for (let i = 0; i < 8; i++) assert.equal((await signIn("unknown", freshPassword())).status, 401);
  const limited = await signIn("unknown", freshPassword());
  assert.equal(limited.status, 429);
  assert.ok(Number(limited.headers.get("Retry-After")) > 0);
});

test("only the uploader can attach a staged avatar and saving publishes it in the account transaction", async (t) => {
  const { env, api, signIn } = fixture(t);
  const dev = await signIn("dev", env.CMS_BOOTSTRAP_PASSWORD);
  const avatar = "/cms-media/" + crypto.randomUUID() + ".png";
  await env.DB.prepare(
    "INSERT INTO cms_media(url,owner,size,mime,created_at) VALUES(?,?,42,'image/png',?)",
  )
    .bind(avatar, dev.body.user.id, Date.now())
    .run();
  const password = freshPassword();
  const admin = await api("POST", "users", { username: "editor", role: "Admin", password }, dev.cookie);
  const editor = await signIn("editor", password);
  const form = { username: "photographer", role: "Operator", password, photo: avatar };
  assert.equal((await api("POST", "users", form, editor.cookie)).status, 409);
  assert.equal(
    await env.DB.prepare("SELECT state FROM cms_media WHERE url=?").bind(avatar).first("state"),
    "staged",
  );
  const result = await api("POST", "users", form, dev.cookie);
  assert.equal(result.status, 201);
  assert.equal(result.body.user.photo, avatar);
  assert.equal(
    await env.DB.prepare("SELECT state FROM cms_media WHERE url=?").bind(avatar).first("state"),
    "saved",
  );
  assert.equal(
    (await api("PATCH", "users/" + admin.body.user.id, { version: 1, photo: avatar }, editor.cookie))
      .status,
    200,
  );
});
