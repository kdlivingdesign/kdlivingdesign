import { DatabaseSync } from "node:sqlite";
import { mkdirSync, readFileSync, readdirSync, existsSync } from "node:fs";
import { readFile, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { createHash } from "node:crypto";

// Matches the D1 operations used by the application, including atomic batches.
export function localDatabase(filename, migrations) {
  const sqlite = new DatabaseSync(filename);
  sqlite.exec(
    "PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS local_migrations(name TEXT PRIMARY KEY, digest TEXT NOT NULL)",
  );
  for (const name of readdirSync(migrations)
    .filter((n) => n.endsWith(".sql"))
    .sort()) {
    const sql = readFileSync(path.join(migrations, name), "utf8");
    const digest = createHash("sha256")
      .update(sql.replace(/^--> statement-breakpoint\r?\n/gm, ""))
      .digest("hex");
    sqlite.exec("BEGIN IMMEDIATE");
    try {
      const prior = sqlite.prepare("SELECT digest FROM local_migrations WHERE name=?").get(name);
      if (prior && prior.digest !== digest) throw new Error("An applied CMS migration changed: " + name);
      if (!prior) {
        sqlite.exec(sql);
        sqlite.prepare("INSERT INTO local_migrations VALUES(?,?)").run(name, digest);
      }
      sqlite.exec("COMMIT");
    } catch (error) {
      sqlite.exec("ROLLBACK");
      throw error;
    }
  }
  function statement(sql, parameters = []) {
    const compiled = sqlite.prepare(sql);
    const all = () => ({ results: compiled.all(...parameters), success: true });
    const run = () => {
      const result = compiled.run(...parameters);
      return { success: true, meta: { changes: Number(result.changes) }, results: [] };
    };
    return {
      sql,
      bind: (...values) => statement(sql, values),
      first: async (column) => {
        const row = compiled.get(...parameters);
        return column ? (row?.[column] ?? null) : (row ?? null);
      },
      all: async () => all(),
      run: async () => run(),
      execute: () => (compiled.columns().length ? all() : run()),
    };
  }
  return {
    prepare: statement,
    storedBytes: () =>
      sqlite.prepare("PRAGMA page_count").get().page_count *
      sqlite.prepare("PRAGMA page_size").get().page_size,
    close: () => sqlite.close(),
    batch: async (statements) => {
      sqlite.exec("BEGIN IMMEDIATE");
      try {
        const results = statements.map((s) => s.execute());
        sqlite.exec("COMMIT");
        return results;
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
  };
}

export function localBucket(root) {
  mkdirSync(root, { recursive: true });
  function file(key) {
    if (!/^[a-f\d-]+\.(webp|png|jpg|gif)$/i.test(key)) throw new Error("Invalid media key");
    return path.join(root, key);
  }
  return {
    put: async (key, body) => writeFile(file(key), Buffer.from(body)),
    get: async (key) => {
      try {
        return { body: await readFile(file(key)) };
      } catch (e) {
        if (e.code === "ENOENT") return null;
        throw e;
      }
    },
    delete: async (key) => {
      try {
        await unlink(file(key));
      } catch (e) {
        if (e.code !== "ENOENT") throw e;
      }
    },
  };
}

// Serverless instances cannot share the local SQLite database or media directory.
export function usesBundledCatalog() {
  const { VERCEL, VERCEL_ENV, AWS_LAMBDA_FUNCTION_NAME, LAMBDA_TASK_ROOT } = process.env;
  return VERCEL_ENV !== "development" && (
    VERCEL === "1" || VERCEL_ENV === "production" || VERCEL_ENV === "preview" ||
    Boolean(AWS_LAMBDA_FUNCTION_NAME && LAMBDA_TASK_ROOT)
  );
}

export function getRuntime() {
  if (usesBundledCatalog()) return null;
  if (globalThis.__kdCmsRuntime) return globalThis.__kdCmsRuntime;
  const root = process.env.CMS_DATA_DIR || path.join(process.cwd(), ".cms-data");
  mkdirSync(root, { recursive: true, mode: 0o700 });
  const migrations = path.join(process.cwd(), "drizzle");
  if (!existsSync(migrations)) throw new Error("CMS migrations are missing");
  return (globalThis.__kdCmsRuntime = {
    ...process.env,
    DB: localDatabase(path.join(root, "cms.sqlite"), migrations),
    BUCKET: localBucket(path.join(root, "media")),
  });
}
