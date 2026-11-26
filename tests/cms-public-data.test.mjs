import test from "node:test";
import assert from "node:assert/strict";
import { answerTurn } from "../src/features/chat/conversation.js";
import {
  contactChannels,
  consultationLink,
  defaultChannels,
  lineContactDetails,
} from "../src/features/contact/channels.js";
import { products } from "../src/lib/products.js";
import { websiteStructuredData } from "../src/lib/seo.js";

test("the published contact order, labels, destinations and visibility reach Thai and English answers and organization data", () => {
  const channels = [
    {
      ...defaultChannels.find((c) => c.type === "email"),
      url: "mailto:team@example.test",
      detail: { th: "ทีม", en: "Team" },
    },
    { ...defaultChannels.find((c) => c.type === "map"), enabled: false },
    { ...defaultChannels[0], url: "/contact/?source=site#consultation" },
    { ...defaultChannels.find((c) => c.type === "line"), url: "https://line.me/R/oaMessage/%40example" },
  ];
  for (const lang of ["th", "en"]) {
    const contacts = contactChannels(lang, channels);
    assert.deepEqual(
      contacts.map((c) => c.type),
      ["email", "enquiry", "line"],
    );
    assert.equal(lineContactDetails(contacts[2]).direct, "https://line.me/R/oaMessage/%40example");
    const handoff = consultationLink(lang, contacts, { id: "model", variant: "blue" });
    assert.equal(
      handoff.href,
      (lang === "en" ? "/en" : "") + "/contact/?source=site&id=model&variant=blue#consultation",
    );
    const reply = answerTurn(
      lang,
      { question: lang === "th" ? "ขออีเมลและแผนที่" : "Email and directions please" },
      { contacts },
    ).reply;
    assert.ok(reply.links.some((link) => link.href === "mailto:team@example.test"));
    assert.ok(!reply.links.some((link) => link.href?.includes("google")));
    const org = JSON.parse(JSON.stringify(websiteStructuredData(lang, channels)))["@graph"][0];
    assert.equal(org.email, "team@example.test");
    assert.equal(org.telephone, undefined);
    assert.equal(org.sameAs, undefined);
    assert.equal(org.location.length, 1);
  }
});

test("chat follows the published catalog after price changes and removal", () => {
  const source = products.find((p) => !p.variants?.length);
  const product = {
    ...source,
    price: 1205,
    shortName: "Studio Sample",
    name: "Studio Sample",
    id: "studio-sample",
  };
  const entry = { question: "What is the price of Studio Sample?", before: {} };
  const reply = answerTurn("en", entry, { products: [product], contacts: [] }).reply;
  assert.ok(
    reply.cards.some((card) => card.price.includes("1,205") && card.href.includes("studio-sample")),
  );
  const removed = answerTurn("en", entry, { products: [], contacts: [] }).reply;
  assert.deepEqual(removed.cards, []);
});

test("service coverage includes the North and Isan while the stock hub keeps its physical address", () => {
  for (const [lang, areas, stock] of [
    ["th", ["ภาคเหนือ", "ภาคอีสาน"], "ขอนแก่น"],
    ["en", ["Northern Thailand", "Northeastern Thailand (Isan)"], "Khon Kaen"],
  ]) {
    const graph = websiteStructuredData(lang, defaultChannels)["@graph"];
    const organization = graph.find(node => node["@type"] === "Organization");
    const service = graph.find(node => node["@type"] === "Service");
    assert.deepEqual(service.areaServed.map(area => area.name), areas);
    assert.deepEqual(organization.areaServed, service.areaServed);
    assert.equal(organization.location[0].address.addressRegion, stock);
  }
});
