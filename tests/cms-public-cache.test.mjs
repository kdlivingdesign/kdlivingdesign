import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { kinds, readPublishedItems, readSection, saveSection, trashAction } from "../cms/server/content.mjs";
import { localDatabase } from "../cms/server/local.mjs";

const user = { username: "test-publisher", role: "Admin" };

function databases(t) {
  const directory = mkdtempSync(path.join(tmpdir(), "kd-public-cache-"));
  const file = path.join(directory, "cms.sqlite");
  const migrations = path.resolve("drizzle");
  const reader = localDatabase(file, migrations);
  const writer = { DB: localDatabase(file, migrations) };
  t.after(() => {
    reader.close();
    writer.DB.close();
    rmSync(directory, { recursive: true, force: true });
  });
  const reads = { revisions: 0, snapshots: 0 };
  const hooks = {};
  const DB = {
    prepare(sql) {
      const statement = reader.prepare(sql);
      if (!sql.includes("FROM cms_sections")) return statement;
      return {
        bind(...args) {
          const bound = statement.bind(...args);
          return {
            ...bound,
            async first(column) {
              reads.revisions++;
              const revision = await bound.first(column);
              const hook = hooks.afterRevision;
              delete hooks.afterRevision;
              await hook?.();
              return revision;
            },
          };
        },
      };
    },
    async batch(statements) {
      assert.ok(statements.some((statement) => statement.sql.includes("FROM cms_records")));
      reads.snapshots++;
      const result = await reader.batch(statements);
      const hook = hooks.afterSnapshot;
      delete hooks.afterSnapshot;
      await hook?.();
      return result;
    },
  };
  return { publicEnv: { DB }, writer, reads, hooks };
}

test("bundled public sections are reused, immutable and isolated from editable sections", async () => {
  for (const kind of kinds) {
    const items = await readPublishedItems(null, kind);
    assert.strictEqual(await readPublishedItems(null, kind), items);
    assert.deepEqual(items, (await readSection(null, kind)).items.map(({ id, data }) => ({ ...data, id })));
    assert.ok(Object.isFrozen(items));
  }
  const publicSlides = await readPublishedItems(null, "slides");
  const editor = await readSection(null, "slides");
  editor.items[0].data.alt.en = "Editor change";
  assert.notEqual(publicSlides[0].alt.en, "Editor change");
  assert.throws(() => { publicSlides[0].alt.en = "Changed"; }, TypeError);
  await assert.rejects(readPublishedItems(null, "users"), (e) => e.status === 404);
});

test("the storefront checks one revision per read and reflects publication, removal and restore on a second connection", async (t) => {
  const { publicEnv, writer, reads } = databases(t);
  const bundled = await readPublishedItems(null, "slides");
  assert.strictEqual(await readPublishedItems(publicEnv, "slides"), bundled);
  assert.strictEqual(await readPublishedItems(publicEnv, "slides"), bundled);
  assert.deepEqual(reads, { revisions: 2, snapshots: 0 });

  const [slide] = (await readSection(writer, "slides")).items;
  slide.data.alt.en = "First publication";
  const first = await saveSection(writer, "slides", { revision: 0, items: [slide] }, user);
  const published = await readPublishedItems(publicEnv, "slides");
  assert.equal(published[0].alt.en, "First publication");
  assert.strictEqual(await readPublishedItems(publicEnv, "slides"), published);
  assert.deepEqual(reads, { revisions: 4, snapshots: 1 });

  const other = databases(t);
  slide.data.alt.en = "Other database";
  await saveSection(other.writer, "slides", { revision: 0, items: [slide] }, user);
  assert.equal((await readPublishedItems(other.publicEnv, "slides"))[0].alt.en, "Other database");
  assert.strictEqual(await readPublishedItems(publicEnv, "slides"), published);

  await saveSection(writer, "slides", { revision: first.revision, items: [] }, user);
  const empty = await readPublishedItems(publicEnv, "slides");
  assert.deepEqual(empty, []);
  assert.strictEqual(await readPublishedItems(publicEnv, "slides"), empty);
  await trashAction(writer, "slides", slide.id, "restore", user);
  assert.equal((await readPublishedItems(publicEnv, "slides"))[0].alt.en, "First publication");
  assert.deepEqual(reads, { revisions: 8, snapshots: 3 });
});

test("a publication between validation and the snapshot is cached at its actual revision", async (t) => {
  const { publicEnv, writer, reads, hooks } = databases(t);
  const initial = await readSection(writer, "slides");
  const first = await saveSection(writer, "slides", initial, user);
  hooks.afterRevision = () => saveSection(writer, "slides", { revision: first.revision, items: [] }, user);
  const current = await readPublishedItems(publicEnv, "slides");
  assert.deepEqual(current, []);
  assert.strictEqual(await readPublishedItems(publicEnv, "slides"), current);
  assert.deepEqual(reads, { revisions: 2, snapshots: 1 });
});

test("a delayed older snapshot cannot replace a newer publication; failed reads retry", async (t) => {
  const { publicEnv, writer, reads, hooks } = databases(t);
  const first = await saveSection(writer, "slides", await readSection(writer, "slides"), user);
  const started = Promise.withResolvers();
  const release = Promise.withResolvers();
  hooks.afterSnapshot = () => {
    started.resolve();
    return release.promise;
  };
  const old = readPublishedItems(publicEnv, "slides");
  await started.promise;
  try {
    await saveSection(writer, "slides", { revision: first.revision, items: [] }, user);
    const updated = await readPublishedItems(publicEnv, "slides");
    assert.deepEqual(updated, []);
    release.resolve();
    assert.strictEqual(await old, updated);
    assert.strictEqual(await readPublishedItems(publicEnv, "slides"), updated);
  } finally {
    release.resolve();
  }
  assert.equal(reads.snapshots, 2);
  hooks.afterRevision = () => { throw Error("Unable to validate revision"); };
  await assert.rejects(readPublishedItems(publicEnv, "slides"), /Unable to validate revision/);
  await trashAction(writer, "slides", first.items[0].id, "restore", user);
  hooks.afterSnapshot = () => { throw Error("Database unavailable"); };
  await assert.rejects(readPublishedItems(publicEnv, "slides"), /Database unavailable/);
  const restored = await readPublishedItems(publicEnv, "slides");
  assert.deepEqual(restored.map((item) => item.id), [first.items[0].id]);
  assert.strictEqual(await readPublishedItems(publicEnv, "slides"), restored);
  assert.equal(reads.snapshots, 4);
});
