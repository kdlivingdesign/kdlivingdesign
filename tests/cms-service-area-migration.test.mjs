import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const migration = name => readFileSync(new URL("../drizzle/" + name + ".sql", import.meta.url), "utf8");
const regionalCopy = migration("0003_regional_service_area");
const oldHomeTitle = {
  en: "Furniture & built-ins in Khon Kaen",
  th: "เฟอร์นิเจอร์และบิวท์อิน ขอนแก่น",
};

function database(t) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  db.exec(migration("0000_content"));
  db.exec(migration("0002_media_references"));
  return db;
}

test("regional copy updates exact translations once and preserves custom data and Trash", t => {
  const db = database(t);
  db.exec("INSERT INTO cms_sections VALUES ('pages', 8, 'old-token'), ('projects', 3, 'other-token')");
  const insert = db.prepare("INSERT INTO cms_records(kind,id,data,position,version,deleted_at) VALUES(?,?,?,4,7,?)");
  const home = {
    title: { ...oldHomeTitle, th: oldHomeTitle.th + " " },
    seoTitle: { en: "Khon Kaen furniture | Check delivery to the North and Isan", th: "Custom Thai SEO" },
    intro: { en: oldHomeTitle.en },
    custom: { note: oldHomeTitle.en },
  };
  const projects = { seoTitle: { th: "ตัวอย่างห้องและเฟอร์นิเจอร์บิวท์อินขอนแก่น" } };
  insert.run("pages", "home", JSON.stringify(home), null);
  insert.run("pages", "projects", JSON.stringify(projects), 500);
  insert.run("pages", "products", JSON.stringify({ title: oldHomeTitle }), null);
  insert.run("projects", "home", JSON.stringify(home), null);
  const read = (kind, id) => {
    const row = db.prepare("SELECT data,position,version,deleted_at FROM cms_records WHERE kind=? AND id=?").get(kind,id);
    return { ...row, data: JSON.parse(row.data) };
  };
  const section = kind => ({ ...db.prepare("SELECT revision,token FROM cms_sections WHERE kind=?").get(kind) });
  const otherPage = read("pages", "products");
  const otherCollection = read("projects", "home");

  db.exec(regionalCopy);
  const expectedHome = {
    ...home,
    title: { ...home.title, en: "Furniture & built-ins for Northern Thailand and Isan" },
    seoTitle: { ...home.seoTitle, en: "Furniture and custom built-ins for Northern Thailand and Isan" },
  };
  assert.deepEqual(read("pages", "home"), { data: expectedHome, position: 4, version: 8, deleted_at: null });
  assert.deepEqual(read("pages", "projects"), {
    data: { seoTitle: { th: "ตัวอย่างห้องและงานบิวท์อินสำหรับภาคเหนือและอีสาน" } },
    position: 4, version: 8, deleted_at: 500,
  });
  assert.deepEqual(read("pages", "products"), otherPage);
  assert.deepEqual(read("projects", "home"), otherCollection);
  assert.deepEqual(section("pages"), { revision: 9, token: null });
  assert.deepEqual(section("projects"), { revision: 3, token: "other-token" });

  db.exec(regionalCopy);
  assert.equal(read("pages", "home").version, 8);
  assert.equal(read("pages", "projects").version, 8);
  assert.equal(section("pages").revision, 9);
});

test("regional copy leaves unpublished and intentionally empty sections alone", t => {
  const db = database(t);
  db.exec(regionalCopy);
  assert.equal(db.prepare("SELECT count(*) AS total FROM cms_sections").get().total, 0);
  db.exec("INSERT INTO cms_sections VALUES ('pages', 4, 'keep')");
  db.exec(regionalCopy);
  assert.deepEqual({ ...db.prepare("SELECT revision,token FROM cms_sections").get() }, { revision: 4, token: "keep" });
  assert.equal(db.prepare("SELECT count(*) AS total FROM cms_records").get().total, 0);
});