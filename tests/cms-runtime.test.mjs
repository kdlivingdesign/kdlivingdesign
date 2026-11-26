import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { adminApi } from "../cms/server/api.mjs";
import { kinds, readSection, saveSection } from "../cms/server/content.mjs";
import { localDatabase } from "../cms/server/local.mjs";
import { mediaResponse } from "../cms/server/media.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
const runtimeUrl = new URL("../cms/server/local.mjs", import.meta.url).href;
const lambda = { AWS_LAMBDA_FUNCTION_NAME: "test-function", LAMBDA_TASK_ROOT: "/var/task" };

function temporaryDirectory(t) {
  const directory = mkdtempSync(path.join(tmpdir(), "kd-cms-runtime-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  return directory;
}

function probeRuntime(cwd, flags) {
  const env = { ...process.env };
  for (const name of ["VERCEL", "VERCEL_ENV", "AWS_LAMBDA_FUNCTION_NAME", "LAMBDA_TASK_ROOT", "CMS_DATA_DIR"]) {
    delete env[name];
  }
  const script = `
    import { getRuntime } from ${JSON.stringify(runtimeUrl)};
    const runtime = getRuntime();
    console.log(runtime === null ? "bundled" : "sqlite");
    runtime?.DB.close();
  `;
  return execFileSync(process.execPath, ["--input-type=module", "-e", script], {
    cwd, env: { ...env, ...flags }, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
  }).trim();
}

test("Vercel and Lambda read bundled content without creating local CMS storage", (t) => {
  const cwd = temporaryDirectory(t);
  const configured = { CMS_DATA_DIR: path.join(cwd, "explicit-storage") };
  for (const flags of [
    { VERCEL: "1" },
    { VERCEL_ENV: "preview", ...configured },
    { VERCEL_ENV: "production", ...configured },
    { ...lambda, ...configured },
  ]) {
    assert.equal(probeRuntime(cwd, flags), "bundled");
    assert.deepEqual(readdirSync(cwd), []);
  }
});

test("local production builds and vercel dev retain SQLite, including deliberately empty sections", async (t) => {
  const directory = temporaryDirectory(t);
  const flags = { CMS_DATA_DIR: directory, NODE_ENV: "production" };
  assert.equal(probeRuntime(root, flags), "sqlite");
  assert.equal(probeRuntime(root, { ...flags, ...lambda, VERCEL: "1", VERCEL_ENV: "development" }), "sqlite");

  const dbPath = path.join(directory, "cms.sqlite");
  const migrations = path.join(root, "drizzle");
  const db = localDatabase(dbPath, migrations);
  try {
    for (const kind of kinds) {
      const bundled = await readSection(null, kind);
      assert.ok(bundled.items.length > 0, kind);
      assert.deepEqual(await readSection({ DB: db }, kind), bundled, kind);
    }
    await saveSection({ DB: db }, "slides", { revision: 0, items: [] }, { username: "tester", role: "Admin" });
  } finally {
    db.close();
  }
  const reopened = localDatabase(dbPath, migrations);
  try {
    assert.deepEqual(await readSection({ DB: reopened }, "slides"), { revision: 1, items: [] });
    assert.ok((await readSection(null, "slides")).items.length > 0);
  } finally {
    reopened.close();
  }
});

test("unconfigured CMS endpoints return an explicit non-cacheable storage error", async () => {
  const origin = "https://example.test";
  const asset = "/cms-media/example.webp";
  const responses = [
    await adminApi(new Request(origin + "/api/cms/content/slides"), null, ["content", "slides"]),
    await adminApi(new Request(origin + "/api/cms/content/slides", { method: "PUT", headers: { origin } }), null, ["content", "slides"]),
    await mediaResponse(null, asset, new Request(origin + asset)),
  ];
  for (const response of responses) {
    assert.equal(response.status, 503);
    assert.match(response.headers.get("cache-control"), /no-store/);
    assert.equal((await response.json()).code, "CMS_STORAGE_UNAVAILABLE");
  }
});
