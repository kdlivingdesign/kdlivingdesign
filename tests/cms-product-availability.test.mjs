import assert from "node:assert/strict";
import test from "node:test";
import { seeds, validateContent } from "../cms/server/content-model.mjs";
import { availabilityOptions, productAvailability } from "../src/lib/productAvailability.js";

test("stock status is optional and a variant never inherits another SKU's status", () => {
  const group = structuredClone(seeds.products.find(row => row.id === "combination-coffee-table"));
  validateContent("products", [group]);
  assert.equal(productAvailability(group.data.variants[0], "th"), undefined);
  group.data.availability = "InStock";
  group.data.variants[1].availability = "OutOfStock";
  validateContent("products", [group]);
  assert.equal(productAvailability(group.data, "en"), undefined);
  assert.equal(productAvailability(group.data.variants[0], "en"), undefined);
  assert.deepEqual(productAvailability(group.data.variants[1], "en"), {
    url: "https://schema.org/OutOfStock", label: "Out of stock",
  });
  assert.deepEqual(productAvailability(group.data.variants[1], "th"), {
    url: "https://schema.org/OutOfStock", label: "สินค้าหมด",
  });
});

test("CMS stock choices validate for a single SKU and produce a status in both languages", () => {
  const single = structuredClone(seeds.products.find(row => row.id === "creamy-senbei-sofa"));
  assert.equal(productAvailability(single.data, "en"), undefined);
  for (const { code, en, th } of availabilityOptions) {
    single.data.availability = code;
    validateContent("products", [single]);
    const url = "https://schema.org/" + code;
    assert.deepEqual(productAvailability(single.data, "en"), { url, label: en });
    assert.deepEqual(productAvailability(single.data, "th"), { url, label: th });
  }
  delete single.data.availability;
  validateContent("products", [single]);
  assert.equal(productAvailability(single.data, "th"), undefined);
});

test("server-side validation rejects unknown stock codes on products and variants", () => {
  const group = structuredClone(seeds.products.find(row => row.id === "combination-coffee-table"));
  const single = structuredClone(seeds.products.find(row => row.id === "creamy-senbei-sofa"));
  for (const [row, item] of [[group, group.data.variants[0]], [single, single.data]]) {
    for (const invalid of ["Pending", "https://schema.org/InStock", ["InStock"], 1]) {
      item.availability = invalid;
      assert.throws(() => validateContent("products", [row]), /Invalid stock status/);
      assert.equal(productAvailability(item, "en"), undefined);
    }
  }
});
