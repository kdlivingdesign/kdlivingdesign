import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { localDatabase, localBucket } from "../cms/server/local.mjs";
import { readSection, saveSection, contentTrash, trashAction } from "../cms/server/content.mjs";
import { cleanupUpload, mediaResponse, upload } from "../cms/server/media.mjs";
import { usage } from "../cms/server/usage.mjs";

const user = { id: "staff", username: "staff", role: "Admin" };
function fixture(t) {
  const directory = mkdtempSync(path.join(os.tmpdir(), "kd-cms-test-"));
  const DB = localDatabase(path.join(directory, "test.sqlite"), path.resolve("drizzle"));
  t.after(() => {
    DB.close();
    rmSync(directory, { recursive: true, force: true });
  });
  return { DB, BUCKET: localBucket(directory) };
}
function clone(value) {
  return structuredClone(value);
}
const status = (n) => (error) => error instanceof Response && error.status === n;

test("publication is atomic across competing editors; Trash restores original data", async (t) => {
  const env = fixture(t),
    first = await readSection(env, "products");
  const a = clone(first),
    b = clone(first),
    removed = a.items.shift();
  b.items[0].data.name += " edit";
  const writes = await Promise.allSettled([
    saveSection(env, "products", a, user),
    saveSection(env, "products", b, user),
  ]);
  assert.equal(writes.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(writes.find((r) => r.status === "rejected").reason.status, 409);
  const displayed = await readSection(env, "products");
  if (displayed.items.length === first.items.length) {
    const next = clone(displayed);
    next.items.shift();
    await saveSection(env, "products", next, user);
  }
  assert.equal((await contentTrash(env))[0].id, removed.id);
  await assert.rejects(
    trashAction(env, "products", removed.id, "purge", { ...user, role: "Operator" }),
    status(403),
  );
  await trashAction(env, "products", removed.id, "restore", user);
  const restored = (await readSection(env, "products")).items.find((r) => r.id === removed.id);
  assert.equal(restored.data.sku, removed.data.sku);
  assert.deepEqual(restored.data.gallery, removed.data.gallery);
});

test("published empty sections remain empty; recoverable images survive cleanup", async (t) => {
  const env = fixture(t);
  const request = new Request("https://example.test/api/cms/media/", {
    method: "POST",
    body: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==",
      "base64",
    ),
  });
  const { url } = await (await upload(request, env, user)).json();
  const section = await readSection(env, "slides");
  section.items[0].data = { ...section.items[0].data, image: url };
  const saved = await saveSection(env, "slides", section, user);
  const imageUrl = "https://example.test" + url;
  const image = await mediaResponse(env, url, new Request(imageUrl));
  const tag = image.headers.get("etag");
  assert.ok(tag);
  assert.equal(image.headers.get("cache-control"), "public, no-cache");
  const conditional = new Request(imageUrl, { headers: { "If-None-Match": '"previous", W/' + tag } });
  const validated = await mediaResponse({ ...env, BUCKET: { get: () => assert.fail("Unneeded media read") } }, url, conditional);
  assert.equal(validated.status, 304);
  assert.equal(validated.body, null);
  assert.equal(validated.headers.get("etag"), tag);
  await saveSection(env, "slides", { revision: saved.revision, items: [] }, user);
  await assert.rejects(mediaResponse(env, url, conditional), status(401));
  assert.equal((await readSection(env, "slides")).items.length, 0);
  await assert.rejects(cleanupUpload(env, user, url), status(409));
  await assert.rejects(mediaResponse(env, url, new Request("https://example.test" + url)), status(401));
  await trashAction(env, "slides", section.items[0].id, "restore", user);
  assert.equal((await readSection(env, "slides")).items[0].data.image, url);
  assert.equal(
    (await mediaResponse(env, url, new Request("https://example.test" + url))).headers.get(
      "content-type",
    ),
    "image/png",
  );
});

test("usage reports actual storage and unknown external values; refresh is rate limited", async (t) => {
  const env = fixture(t),
    request = new Request("https://example.test/api/cms/usage/refresh/", { method: "POST" });
  const first = await (await usage(request, env, ["usage", "refresh"], user)).json();
  assert.ok(first.providers.find((p) => p.id === "d1").used > 0);
  assert.equal(first.providers.find((p) => p.id === "cloudinary").used, null);
  assert.equal((await usage(request, env, ["usage", "refresh"], user)).status, 429);
  await assert.rejects(
    usage(request, env, ["usage", "refresh"], { ...user, role: "Operator" }),
    status(403),
  );
});
