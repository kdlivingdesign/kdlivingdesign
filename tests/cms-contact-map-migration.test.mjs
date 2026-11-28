import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { directionsUrl } from "../src/lib/showroomContact.js";

const migration = name => readFileSync(new URL("../drizzle/" + name + ".sql", import.meta.url), "utf8");
const contactMap = migration("0005_contact_map");
const originalUrl = "https://www.google.com/maps/dir/?api=1&destination=16.5547953%2C102.0694461";

function database(t) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec(migration("0000_content"));
  return db;
}

test("the contact map migration changes only the original destination, including in Trash", t => {
  const db = database(t);
  const data = { type: "map", url: originalUrl, enabled: false, label: { en: "Custom label" } };
  const other = { ...data, url: "https://maps.google.com/?q=Custom" };
  const insert = db.prepare("INSERT INTO cms_records VALUES ('settings', ?, ?, 4, 7, ?)");
  const record = id => db.prepare("SELECT data,position,version,deleted_at FROM cms_records WHERE id=?").get(id);
  const section = () => ({ ...db.prepare("SELECT revision,token FROM cms_sections WHERE kind='settings'").get() });
  db.exec("INSERT INTO cms_sections VALUES ('settings', 8, 'original-token')");
  insert.run("map", JSON.stringify(data), 500);
  insert.run("custom-map", JSON.stringify(other), null);
  const custom = record("custom-map");

  db.exec(contactMap);
  db.exec(contactMap);
  const updated = record("map");
  assert.deepEqual(JSON.parse(updated.data), { ...data, url: directionsUrl });
  assert.deepEqual([updated.position, updated.version, updated.deleted_at], [4, 8, 500]);
  assert.deepEqual(record("custom-map"), custom);
  assert.deepEqual(section(), { revision: 9, token: null });
});

test("a custom destination and an unpublished section retain their state", t => {
  const db = database(t);
  db.exec(contactMap);
  assert.equal(db.prepare("SELECT count(*) AS total FROM cms_sections").get().total, 0);

  db.exec("INSERT INTO cms_sections VALUES ('settings', 8, 'current-token')");
  const customData = JSON.stringify({ type: "map", url: "https://maps.google.com/?q=Custom" });
  db.prepare("INSERT INTO cms_records VALUES ('settings', 'map', ?, 4, 7, NULL)").run(customData);
  db.exec(contactMap);
  assert.deepEqual({ ...db.prepare("SELECT revision,token FROM cms_sections").get() }, { revision: 8, token: "current-token" });
  assert.deepEqual({ ...db.prepare("SELECT data,version FROM cms_records").get() }, { data: customData, version: 7 });
});
