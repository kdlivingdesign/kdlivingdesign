import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { seeds, validateContent } from "../cms/server/content-model.mjs";
import { products } from "../src/lib/products.js";

const copy = (kind) => structuredClone(seeds[kind]);
const assetExists = (src) => existsSync(new URL("../public" + src, import.meta.url));

test("complete original catalog, room photos and both preview crops have source files", () => {
  for (const [kind, rows] of Object.entries(seeds))
    assert.doesNotThrow(() => validateContent(kind, rows));
  assert.equal(seeds.products.length, products.length);
  for (const { id, data } of seeds.products) {
    const source = products.find((p) => p.id === id);
    for (const field of ["sku", "price", "variants", "details", "gallery", "dimensions"])
      assert.deepEqual(data[field], source[field]);
    assert(assetExists("/assets/products/pages/page-" + data.page + ".webp"));
    for (const src of [...data.gallery, ...data.galleryThumbnails]) assert(assetExists(src), src);
  }
  for (const { data } of seeds.projects)
    for (const photo of data.images) assert(assetExists("/assets/" + photo.file));
  for (const { data } of seeds.slides) assert(assetExists(data.image));
});

test("editing one catalog item retains multilingual variants and rejects incomplete image metadata", () => {
  const rows = copy("products"),
    item = rows.find((r) => r.id === "combination-coffee-table");
  item.data.variants[1].price = 5300;
  validateContent("products", rows);
  item.data.galleryCaptions.pop();
  assert.throws(
    () => validateContent("products", rows),
    (e) => e.item === item.id && e.message.includes("captions"),
  );
});

test("catalog editors can add items without a PDF sheet and cannot reuse another item's SKU", () => {
  const rows = copy("products");
  const p = structuredClone(rows[0]);
  p.id = "another-item";
  p.data.id = p.id;
  p.data.page = null;
  assert.throws(() => validateContent("products", [...rows, p]), /Duplicate SKU/);
  p.data.sku = "NEW-MODEL";
  validateContent("products", [...rows, p]);
});

test("room photo numbers and old shared URLs stay distinct", () => {
  const rows = copy("projects"),
    builtin = rows.find((r) => r.id === "builtin");
  builtin.data.images.reverse();
  validateContent("projects", rows);
  builtin.data.images[0].photoNumber = 2;
  assert.throws(() => validateContent("projects", rows), /reserved/);
});

test("slides require valid timings, safe media and both languages", () => {
  for (const patch of [
    { interval: 1 },
    { interval: 16 },
    { image: "https://example.org/tracker.gif" },
    { image: "/assets/../bad.webp" },
    { alt: { en: "Living room" } },
  ]) {
    const rows = copy("slides");
    Object.assign(rows[0].data, patch);
    assert.throws(() => validateContent("slides", rows));
  }
  validateContent("slides", []);
});

test("contact channels accept new services and reject executable or protocol-relative links", () => {
  const rows = copy("settings");
  rows[0].data.type = "future-service";
  rows[0].data.url = "https://example.com/support";
  validateContent("settings", rows);
  for (const value of [
    "javascript:alert(1)",
    "//example.com",
    "/\\example.com",
    "data:text/html,test",
    "https://guest:pass@example.com",
  ]) {
    rows[0].data.url = value;
    assert.throws(() => validateContent("settings", rows));
  }
  validateContent("settings", []);
});

test("all fixed storefront pages must exist and retain localized titles and SEO", () => {
  const rows = copy("pages");
  assert.throws(() => validateContent("pages", rows.slice(1)));
  rows[0].data.seoTitle.th = "";
  assert.throws(() => validateContent("pages", rows));
});
