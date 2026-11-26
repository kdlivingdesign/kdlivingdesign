import test from "node:test";
import assert from "node:assert/strict";
import { answerQuestion } from "../src/features/chat/answers.js";
import { products } from "../src/lib/products.js";

const ask = (lang, text, context) => answerQuestion({lang, text, context});
const ids = reply => reply.cards?.map(card => card.productId);
const curved = "curved-rounded-sofa";
const senbei = "creamy-senbei-sofa";
const table = "combination-coffee-table";
const sofaIds = (filter = () => true) => products.filter(product => product.typeTh === "โซฟา" && filter(product))
  .sort((a, b) => a.price - b.price).map(product => product.id);

test("Thai and English width, budget and catalog care facts", () => {
  for (const [lang, text] of [["th", "มีโซฟากว้างไม่เกิน ๒ เมตรไหม งบสามหมื่นบาท"],
    ["en", "Show sofas no wider than 2 metres under 30k"]]) {
    const reply = ask(lang, text);
    assert.deepEqual(ids(reply), [curved]);
    assert.match(reply.text, /1\.27/);
    assert.match(reply.text, /26,000/);
  }
  for (const [lang, text] of [["en", "Which sofas have washable covers?"], ["th", "โซฟารุ่นไหนถอดซักได้"]]) {
    assert.deepEqual(ids(ask(lang, text)), [senbei]);
  }
  assert.deepEqual(ids(ask("en", "Which sofas are machine washable?")), []);
  assert.deepEqual(ids(ask("th", "โซฟาสีเขียวงบไม่เกิน ๒๕,๐๐๐ บาท")), []);
  const woolFree = ids(ask("en", "Sofas without wool"));
  assert.ok(woolFree.includes(senbei));
  assert.ok(!woolFree.includes(curved));
  const otherColors = ids(ask("th", "หาโซฟาไม่เอาสีเขียว"));
  assert.ok(otherColors.includes(senbei));
  assert.ok(!otherColors.includes(curved));
  assert.deepEqual(ids(ask("en", "Sofas not over 1.27 m wide")), [curved]);
});

test("metric boundaries, alternative widths and budgets with two endpoints", () => {
  assert.deepEqual(ids(ask("en", "Sofas under 127 cm wide")), []);
  assert.deepEqual(ids(ask("th", "โซฟากว้างไม่เกิน ๑๒๗๐ มม.")), [curved]);
  assert.deepEqual(ids(ask("en", "Sofas under 1 m deep and under 2 m wide")), [curved]);
  const dining = ask("en", "Dining table up to 1.7 m wide");
  const marquetry = dining.cards.find(card => card.productId === "old-money-dining-table");
  assert.match(marquetry.detail, /1\.6 m wide/);
  assert.doesNotMatch(marquetry.detail, /1\.8/);
  assert.deepEqual(ids(ask("en", "Sofas with a budget of 30k-50k")), sofaIds(p => p.price >= 30000 && p.price <= 50000));
  assert.deepEqual(ids(ask("th", "โซฟางบ 20,000 ถึง 30,000 บาท")), [curved]);
  assert.deepEqual(ids(ask("en", "Sofas between 40,000 and 50,000 baht")), sofaIds(p => p.price >= 40000 && p.price <= 50000));
});

test("catalog constraints carry across follow-ups and allow a new category", () => {
  const sofas = ask("en", "Show me sofas");
  assert.deepEqual(ids(sofas), sofaIds());
  const narrowed = ask("en", "under 2 metres wide", sofas.context);
  assert.deepEqual(ids(narrowed), [curved]);
  assert.deepEqual(ids(ask("en", "Which sofa has washable covers?", narrowed.context)), [senbei]);
  assert.deepEqual(ids(ask("en", "and washable?", narrowed.context)), []);
  assert.deepEqual(ids(ask("th", "โซฟารุ่นไหนถอดซักได้", narrowed.context)), [senbei]);
  assert.deepEqual(ids(ask("th", "แล้วถอดซักได้ไหม", narrowed.context)), []);
  const none = ask("en", "and under 25k", narrowed.context);
  assert.deepEqual(ids(none), []);
  assert.deepEqual(ids(ask("en", "up to 27k", none.context)), [curved]);
  assert.deepEqual(ids(ask("en", "show leather beds", narrowed.context)), ["double-cushion-leather-bed", "bauhaus-leather-bed"]);
  assert.deepEqual(ids(ask("th", "ขอดูตัวที่สอง", ask("th", "โซฟา").context)), [sofaIds()[1]]);
});

test("the correct coffee table variant survives a filter or product-page follow-up", () => {
  const small = ask("th", "โต๊ะกลางกว้างไม่เกิน 60 ซม.");
  assert.deepEqual(ids(small), [table]);
  assert.equal(small.cards[0].variant, "803395H-2");
  assert.match(small.text, /5,200/);
  const taller = ask("en", "coffee tables at least 48 cm tall");
  assert.equal(taller.cards[0].variant, small.cards[0].variant);
  const large = ask("en", "What about the large one?", small.context);
  assert.deepEqual(large.cards, [{productId: table, variant: "803395H-1"}]);
  assert.match(large.text, /13,900/);
  const page = {productId: table, variant: "803395H-1", fromProductPage: true};
  assert.deepEqual(ask("en", "Does it fit under 1 m wide?", page).cards, []);
});

test("verified material matches, comparisons and commercial handoff", () => {
  assert.deepEqual(ids(ask("th", "มีเตียงหนังแท้ไหม")), ["bauhaus-leather-bed"]);
  assert.deepEqual(ids(ask("en", "compare the Senbei sofa vs the Bauhaus bed")), ["bauhaus-leather-bed", senbei]);
  const comparison = ask("en", "Compare sofas");
  assert.deepEqual(ids(comparison), sofaIds());
  assert.match(comparison.cards.find(card => card.productId === curved).detail, /1,270/);
  assert.doesNotMatch(comparison.text, /26,000/);
  const stock = ask("th", "โซฟา Senbei มีของไหม");
  assert.ok(stock.links.some(link => link.draft && link.href.includes(senbei)));
  assert.ok(ask("en", "Which sofas are waterproof?").links.some(link => link.draft));
});

test("catalog matches and live stock confirmation stay distinct", () => {
  for (const [lang, question] of [["th", "มีโซฟาพร้อมส่งกว้างไม่เกิน 2 เมตรไหม"], ["en", "Are any sofas under 2 m wide in stock?"]]) {
    const result = ask(lang, question);
    assert.deepEqual(ids(result), [curved]);
    assert.ok(result.links.some(link => link.draft && link.href.includes(curved)));
  }
  const context = ask("en", "Kitchen cabinets").context;
  assert.deepEqual(ask("en", "hello", context).context, context);
  assert.deepEqual(ask("th", "ขอบคุณครับ", context).context, context);
});

test("every catalog SKU reaches the model and its showroom enquiry", () => {
  for (const product of products) {
    const detail = ask("th", product.sku + " ราคาเท่าไร");
    assert.deepEqual(ids(detail), [product.id], product.sku);
    const stock = ask("en", "Is model " + product.sku + " in stock?");
    assert.ok(stock.links.some(link => link.draft && link.href.includes(product.id)), product.sku);
  }
  for (const lang of ["th", "en"]) {
    const reply = ask(lang, "SKU FY0028K");
    assert.match(reply.text, lang === "th" ? /ชุด 2 ตัว/ : /set of 2 chairs/);
  }
});

test("catalog categories include both chair and bedside types, and distinguish built-in enquiries", () => {
  const matches = (text, types) => {
    const expected = products.filter(product => types.includes(product.typeTh)).map(product => product.id);
    assert.ok(expected.length);
    assert.deepEqual(ids(ask("th", text)).sort(), expected.sort(), text);
  };
  matches("เก้าอี้", ["เก้าอี้อาหาร", "เก้าอี้เดี่ยว"]);
  matches("dining chairs", ["เก้าอี้อาหาร"]);
  matches("เก้าอี้โต๊ะอาหาร", ["เก้าอี้อาหาร"]);
  matches("nightstands", ["ตู้ข้างเตียง", "โต๊ะข้างเตียง"]);
  matches("โต๊ะข้างเตียง", ["ตู้ข้างเตียง", "โต๊ะข้างเตียง"]);
  matches("freestanding TV cabinets", ["ตู้วางทีวี"]);
  matches("ตู้รองเท้า", ["ตู้รองเท้า"]);
  matches("upholstered stools", ["สตูล"]);
  assert.deepEqual(ids(ask("th", "สตูลกว้างไม่เกิน 36 ซม.")), ["round-upholstered-stool"]);
  matches("โต๊ะวางต้นไม้", ["โต๊ะวางต้นไม้"]);
  assert.deepEqual(ids(ask("th", "เก้าอี้หนังแท้")), ["leather-swivel-lounge-chair"]);
  assert.deepEqual(ids(ask("en", "faux leather chairs")), ["curved-back-dining-chairs"]);
  assert.deepEqual(ids(ask("en", "show leather sofas under 45,000 baht")), ["padded-arm-leather-sofa"]);
  assert.deepEqual(ids(ask("th", "มีโซฟาหนังแท้ไหม")), []);
  for (const brief of ["สั่งทำตู้วางทีวี", "custom shoe cabinet"]) {
    assert.equal(ask("en", brief).context.topic, "built-in", brief);
  }
  const planning = ask("en", "Plan built-ins").context;
  assert.equal(ask("en", "shoe cabinet", planning).context.topic, "built-in");
  assert.deepEqual(ids(ask("en", "ready-made shoe cabinets", planning)), ["modern-creamy-shoe-cabinet"]);
});
