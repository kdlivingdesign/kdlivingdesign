import { money, tr } from "../../lib/site.js";
import { products as initialProducts } from "../../lib/products.js";

const thaiDigits = { ศูนย์: 0, หนึ่ง: 1, เอ็ด: 1, สอง: 2, ยี่: 2, สาม: 3, สี่: 4, ห้า: 5, หก: 6, เจ็ด: 7, แปด: 8, เก้า: 9 };
const scales = { สิบ: 10, ร้อย: 100, พัน: 1000, หมื่น: 10000, แสน: 100000 };
const thaiNumber = /(?:ศูนย์|หนึ่ง|เอ็ด|สอง|ยี่|สาม|สี่|ห้า|หก|เจ็ด|แปด|เก้า|สิบ|ร้อย|พัน|หมื่น|แสน)+/g;

export function normalizeShoppingText(text) {
  return String(text ?? "").normalize("NFC").toLowerCase()
    .replace(/[๐-๙]/g, digit => String(digit.charCodeAt(0) - 0x0e50))
    .replace(/[‐‑–—]/g, "-").replace(/\s+/g, " ").trim()
    .replace(thaiNumber, (word, offset, source) => {
      // In “3 หมื่น”, keep the multiplier attached to the preceding digits.
      if (word in scales && /\d\s*$/.test(source.slice(0, offset))) return word;
      if (!/สิบ|ร้อย|พัน|หมื่น|แสน/.test(word) && !/^\s*(?:เมตร|ซม\.|มม\.|บาท)/.test(source.slice(offset + word.length))) return word;
      const tokens = word.match(/ศูนย์|หนึ่ง|เอ็ด|สอง|ยี่|สาม|สี่|ห้า|หก|เจ็ด|แปด|เก้า|สิบ|ร้อย|พัน|หมื่น|แสน/g);
      let total = 0, digit;
      for (const token of tokens) {
        if (token in scales) {
          total += (digit ?? 1) * scales[token];
          digit = undefined;
        } else digit = thaiDigits[token];
      }
      return String(total + (digit ?? 0));
    });
}

// Match the material/description in the catalog itself, so an unlisted feature
// is never treated as present. Washing a cover does not confirm machine washing.
const features = [
  ["machineWash", /machine[ -]?wash|ซัก(?:ด้วย)?เครื่อง|ลงเครื่องซัก/, /machine[ -]?wash|ซักเครื่อง/],
  ["wash", /wash|removable covers?|ถอด(?:ปลอก)?ซัก|ซักได้|ถอดปลอก/, /covers for washing|ถอดซักได้/],
  ["leather", /\bleather\b|หุ้มหนัง|โซฟาหนัง|เตียงหนัง|เก้าอี้หนัง/, /leather|cowhide|หนังแท้|หนังเทียม|หนังสังเคราะห์/],
  ["genuineLeather", /(?:genuine|real|natural) leather|cowhide|หนังแท้|หนังวัว/, /(?:genuine|real|natural) leather|cowhide|หนังแท้|หนังวัว/],
  ["fauxLeather", /(?:faux|synthetic|imitation|pu|vegan) leather|leatherette|polyurethane|\bpu\b|หนัง(?:เทียม|สังเคราะห์|พียู)/, /(?:faux|synthetic|imitation|pu|vegan) leather|leatherette|polyurethane|หนัง(?:เทียม|สังเคราะห์|พียู)/],
  ["wool", /\bwool\b|ขนแกะ/, /lamb wool|ขนแกะ/],
  ["boucle", /boucl[eé]|บูเคล/, /bouclé|บูเคล/],
  ["fabric", /fabric sofas?|fabric chairs?|sofas? (?:in |with )?fabric|โซฟาผ้า|เก้าอี้ผ้า/, /fabric|wool upholstery|ผ้าขนแกะ/],
  ["wood", /\bwood(?:en)?\b|สีไม้|โต๊ะไม้|ทำจากไม้/, /wood|walnut veneer/],
  ["walnut", /walnut|วอลนัท/, /walnut|วอลนัท/],
  ["steel", /stainless|สแตนเลส/, /stainless|สแตนเลส/],
  ["green", /\bgreen\b|สีเขียว/, /\bgreen\b|สีเขียว/],
  ["cream", /\bcream\b|สีครีม/, /\bcream\b|สีครีม/],
  ["black", /\bblack\b|สีดำ/, /\bblack\b|สีดำ/],
  ["white", /\bwhite\b|สีขาว/, /\bwhite\b|สีขาว/],
  ["red", /\bred\b|สีแดง/, /\bred\b|สีแดง/],
  ["blue", /\bblue\b|สีน้ำเงิน|สีฟ้า/, /\bblue\b|สีน้ำเงิน|สีฟ้า/],
  ["grey", /\bgr[ae]y\b|สีเทา/, /\bgr[ae]y\b|สีเทา/],
  ["solidWood", /solid wood|ไม้ล้วน|ไม้ตัน|ไม้จริงทั้ง/, /solid wood|ไม้ล้วน|ไม้ตัน|ไม้จริงทั้ง/],
  ["waterproof", /waterproof|water[ -]resistant|กันน้ำ/, /waterproof|water[ -]resistant|กันน้ำ/],
  ["stainproof", /stain[ -](?:resistant|proof)|กันเปื้อน|กันคราบ/, /stain[ -](?:resistant|proof)|กันเปื้อน|กันคราบ/],
  ["dryClean", /dry[ -]?clean|ซักแห้ง/, /dry[ -]?clean|ซักแห้ง/],
];
const colors = ["green", "cream", "black", "white", "red", "blue", "grey"];
const upholstery = ["wool", "boucle", "fabric", "leather", "genuineLeather", "fauxLeather"];

function featureRequests(query) {
  const wanted = [], excluded = [];
  for (const [id, pattern] of features) {
    const match = query.match(pattern);
    if (!match) continue;
    const before = query.slice(0, match.index);
    const after = query.slice(match.index + match[0].length);
    const negated = /(?:without|except|but not|not|no|ไม่(?:เอา|ใช้|ชอบ|ต้องการ|ใช่)|ยกเว้น)\s*(?:a |the |โซฟา|เตียง|เก้าอี้)?\s*$/.test(before) || /^ไม่ได้/.test(after);
    (negated ? excluded : wanted).push(id);
  }
  if ([...wanted, ...excluded].some(id => id === "genuineLeather" || id === "fauxLeather")) {
    return {wanted: wanted.filter(id => id !== "leather"), excluded: excluded.filter(id => id !== "leather")};
  }
  return {wanted, excluded};
}

export function matchesCatalogType(product, type, table) {
  if (type === "เก้าอี้") return product.typeTh.startsWith("เก้าอี้");
  if (type === "ข้างเตียง") return product.typeTh.endsWith("ข้างเตียง");
  if (type) return product.typeTh === type;
  return !table || product.typeTh.startsWith("โต๊ะ");
}

function matchesFeatures(facts, scope) {
  const mentions = id => features.find(([key]) => key === id)?.[2].test(facts);
  // For exclusions, require a documented alternative before suggesting a model.
  return scope.features.every(mentions) && scope.excluded.every(id => {
    const alternatives = colors.includes(id) ? colors : upholstery.includes(id) ? upholstery : [];
    return !mentions(id) && alternatives.some(mentions);
  });
}

const axes = [
  ["depth", /depth|deep|ลึก/],
  ["height", /height|tall|high|สูง/],
  ["width", /width|wide|กว้าง/],
  ["length", /length|long|ยาว/],
];
const measure = /(\d[\d,]*(?:\.\d+)?)\s*(millimet(?:ers?|res?)|centimet(?:ers?|res?)|met(?:ers?|res?)|inches|inch|mm\b|cm\b|m\b|in\b|มิลลิเมตร|เซนติเมตร|เมตร|มม\.?|ซม\.?|ม\.)(?![a-z])/gi;
const amount = /(\d[\d,]*(?:\.\d+)?)(?:\s*(thousand\b|k\b|แสน|หมื่น|พัน))?/g;
const budgetRange = /(?:งบ(?:ประมาณ)?|budget(?: of)?|between|ระหว่าง)?\s*(?:฿|thb\s*)?(\d[\d,]*(?:\.\d+)?)\s*(k|thousand|แสน|หมื่น|พัน)?\s*(?:-|to\b|and\b|ถึง)\s*(?:฿|thb\s*)?(\d[\d,]*(?:\.\d+)?)\s*(k|thousand|แสน|หมื่น|พัน)?\s*(?:บาท|baht|thb)?/g;
const currencyFactor = {thousand: 1000, k: 1000, แสน: 100000, หมื่น: 10000, พัน: 1000};
const comparisons = /(?:no more than|no less than|not over|not under|no (?:wider|deeper|taller|higher|longer) than|at most|up to|under|below|(?:less|cheaper|narrower|shorter|smaller) than|at least|from|more than|over|ไม่เกิน|ไม่ถึง|ไม่ต่ำกว่า|ต่ำกว่า|อย่างน้อย|ตั้งแต่|มากกว่า|เกิน)\s*(?:฿|thb)?\s*$/;

function comparison(before) {
  const phrase = before.match(comparisons)?.[0] || "";
  if (/not over/.test(phrase)) return "max";
  if (/at least|from|not under|no less than|ไม่ต่ำกว่า|อย่างน้อย|ตั้งแต่/.test(phrase)) return "min";
  if (/more than|over|มากกว่า|^เกิน/.test(phrase) && !/no more than/.test(phrase)) return "above";
  if (/under|below|less than|cheaper than|narrower|shorter|smaller|ไม่ถึง|ต่ำกว่า/.test(phrase)) return "below";
  return "max";
}

function readLimits(query) {
  const limits = [];
  const measurementSpans = [];
  for (const match of query.matchAll(measure)) {
    const before = query.slice(measurementSpans.at(-1)?.[1] || 0, match.index);
    const after = query.slice(match.index + match[0].length);
    if (match[2] === "in" && /^\s+[a-z]+/.test(after) && !/^\s+(?:wide|deep|tall|high|long)\b/.test(after)) continue;
    const nextAxis = after.match(/^\s*(?:in\s+)?(width|wide|depth|deep|height|high|tall|long)\b(?!\s*(?:under|below|over|at least|up to))/)?.[1];
    const lastAxis = before.match(/(?:width|wide|depth|deep|length|long|height|high|tall|กว้าง|ลึก|สูง|ยาว)(?!.*(?:width|wide|depth|deep|length|long|height|high|tall|กว้าง|ลึก|สูง|ยาว))/)?.[0];
    const axis = axes.find(([, pattern]) => pattern.test(nextAxis || lastAxis || ""))?.[0] || "width";
    const unit = match[2];
    const factor = /^(?:mm|milli|มม|มิลลิ)/.test(unit) ? 1 : /^(?:cm|centi|ซม|เซนติ)/.test(unit) ? 10 : /^in/.test(unit) ? 25.4 : 1000;
    limits.push({ axis, op: comparison(before), value: Number(match[1].replaceAll(",", "")) * factor });
    measurementSpans.push([match.index, match.index + match[0].length]);
  }
  const usedSpans = [...measurementSpans];
  for (const match of query.matchAll(budgetRange)) {
    const end = match.index + match[0].length;
    if (measurementSpans.some(([a, b]) => match.index < b && end > a)) continue;
    if (!/budget|งบ|฿|thb|baht|บาท|ระหว่าง|between/.test(match[0]) && !match[2] && !match[4]) continue;
    const lower = Number(match[1].replaceAll(",", "")) * (currencyFactor[match[2]] || (!match[2] && Number(match[1]) < 100 ? currencyFactor[match[4]] : 1) || 1);
    const upper = Number(match[3].replaceAll(",", "")) * (currencyFactor[match[4]] || 1);
    limits.push({axis: "price", op: "min", value: lower}, {axis: "price", op: "max", value: upper});
    usedSpans.push([match.index, end]);
  }
  for (const match of query.matchAll(amount)) {
    if (usedSpans.some(([start, end]) => match.index >= start && match.index < end)) continue;
    const before = query.slice(0, match.index);
    const after = query.slice(match.index + match[0].length);
    if (!/งบ(?:ประมาณ)?\s*$|budget(?: (?:of|is))?\s*$|(?:฿|thb)\s*$/.test(before) &&
        !comparisons.test(before) && !/^\s*(?:บาท|baht\b|thb\b)/.test(after) && !match[2]) continue;
    if (/^\s*(?:[×x]|by\s+\d)/.test(after)) continue;
    const factor = currencyFactor[match[2]] || 1;
    limits.push({ axis: "price", op: comparison(before), value: Number(match[1].replaceAll(",", "")) * factor });
  }
  return limits;
}

function matchesValue(value, bound) {
  if (bound.op === "below") return value < bound.value;
  if (bound.op === "above") return value > bound.value;
  if (bound.op === "min") return value >= bound.value;
  return value <= bound.value;
}

function measurements(option) {
  // Catalog dimensions use W × D × H in mm. Dining tables can list two widths.
  const dims = Object.fromEntries(option.dimensions.split("×").map((part, i) => [
    ["width", "depth", "height"][i],
    Array.from(part.split("mm")[0].matchAll(/\d[\d,]*/g), match => Number(match[0].replaceAll(",", ""))),
  ]));
  dims.length = [...new Set(dims.width.map(width => Math.max(width, ...dims.depth)))];
  return dims;
}

function evidence(product, featureIds, lang) {
  if (!featureIds.length) return "";
  if (featureIds.length === 1 && featureIds[0] === "wash") return tr(lang, "The covers can be removed for washing.", "ปลอกผ้าถอดซักได้");
  const material = tr(lang, product.material, product.materialTh);
  if (featureIds.every(id => features.find(([key]) => key === id)?.[2].test(material.toLowerCase()))) return material;
  return tr(lang, product.description, product.th);
}

export function searchCatalog({ lang, query, context, exacts, type, room, table, current, variant, sizeChoice, products = initialProducts, handoff }) {
  const t = (en, th) => tr(lang, en, th);
  if (/(?:ห้อง|ผนัง|room|wall|space).{0,25}\d+(?:\.\d+)?\s*[x×*]\s*\d+/.test(query)) {
    return {text: t("How much width can you use for the furniture? Include the unit, such as 180 cm.",
      "มีพื้นที่วางเฟอร์นิเจอร์กว้างเท่าไร? ระบุหน่วยด้วย เช่น 180 ซม."), links: [],
      context: {...context, shopping: {...context.shopping, type, room, table}}};
  }
  const limits = readLimits(query);
  const {wanted, excluded} = featureRequests(query);
  const cheapest = /cheapest|least expensive|lowest price|ถูกสุด|ถูกที่สุด|ราคาต่ำสุด/.test(query);
  const comparing = exacts.length > 1 || /\bcompar(?:e|ison)|\bvs\.?\b|เทียบ|เปรียบเทียบ|ต่างกัน/.test(query);
  if (exacts.length) {
    type = undefined;
    room = undefined;
    table = false;
  }
  const qualified = Boolean(limits.length || wanted.length || excluded.length || cheapest || comparing);
  const askingDetail = /price|cost|how much|size|dimensions?|width|wide|depth|deep|height|tall|material|fabric|finish|colou?r|sku|รหัส|ขนาด|กว้าง|ลึก|สูง|ราคา|เท่าไหร่|เท่าไร|วัสดุ|สีอะไร/.test(query);
  if (!qualified && (exacts.length || (current && (askingDetail || sizeChoice)) ||
      (!type && !room && !table && !(context.choices?.length && askingDetail)))) return null;
  const prior = context.shopping || {};
  const followUp = /^(?:and\b|also\b|of (?:these|those)|which of|what about|แล้ว|และ|ในบรรดา|ในกลุ่มนี้)/.test(query);
  const freshCategory = (type || room || table) && !followUp;
  const continuing = !exacts.length && !freshCategory && (!type || type === prior.type) &&
    (!room || room === prior.room) && (!table || prior.table);
  const previous = continuing ? prior : {};
  const scope = {
    type: type || previous.type, room: room || previous.room, table: table || previous.table,
    limits: [...(previous.limits || []).filter(old => !limits.some(limit => limit.axis === old.axis)), ...limits],
    features: [...new Set([...(previous.features || []).filter(id => !excluded.includes(id)), ...wanted])],
    excluded: [...new Set([...(previous.excluded || []).filter(id => !wanted.includes(id)), ...excluded])],
  };
  let pool = products;
  if (exacts.length) pool = exacts;
  else if (current && qualified && !Object.keys(prior).length && !type && !room && !table) pool = [current];
  const results = [];
  for (const product of pool) {
    if (!matchesCatalogType(product, scope.type, scope.table) || (scope.room && product.category !== scope.room)) continue;
    const facts = [product.material, product.materialTh, product.description, product.th].join(" ").toLowerCase();
    if (!matchesFeatures(facts, scope)) continue;
    const options = product.variants || [product];
    const requestVariant = sizeChoice || context.fromProductPage || (variant && query.includes(variant.sku.toLowerCase()));
    const variants = current === product && variant && requestVariant ? [variant] : options;
    const matching = [];
    for (const option of variants) {
      const dims = measurements(option);
      const fits = axes.every(([axis]) => {
        const bounds = scope.limits.filter(bound => bound.axis === axis);
        return dims[axis]?.some(value => bounds.every(bound => matchesValue(value, bound)));
      });
      if (!fits || !scope.limits.filter(bound => bound.axis === "price").every(bound => matchesValue(option.price, bound))) continue;
      matching.push({ product, option, dims });
    }
    matching.sort((a, b) => a.option.price - b.option.price);
    if (matching.length) results.push(matching[0]);
  }
  results.sort((a, b) => a.option.price - b.option.price);
  const selected = cheapest ? results.slice(0, 1) : results;
  const next = { shopping: scope };
  if (selected.length === 1) {
    next.productId = selected[0].product.id;
    if (selected[0].product.variants) next.variant = selected[0].option.sku;
  }
  if (!selected.length) {
    const subject = pool.length === 1 ? pool[0] : null;
    if (subject) next.productId = subject.id;
    const params = subject ? {id: subject.id, ...(variant && {variant: variant.sku})} : {topic: "furniture"};
    return {text: t("I couldn’t confirm a match in the catalog. Ask the showroom about other options.",
      "ยังไม่พบรุ่นที่ตรงตามเงื่อนไขในแคตตาล็อก สอบถามตัวเลือกอื่นกับโชว์รูมได้"),
      links: [handoff(params, t("Ask the showroom", "สอบถามโชว์รูม"))],
      cards: [], context: next};
  }
  const cards = selected.map(({product, option, dims}) => {
    const facts = [];
    if (comparing || (!scope.limits.some(bound => bound.axis !== "price") && /dimensions?|sizes?|ขนาด|กว้าง|ลึก|สูง|width|height|depth/.test(query))) {
      facts.push(t(option.dimensions, option.dimensionsTh));
    }
    else for (const [axis] of axes) {
      const bounds = scope.limits.filter(bound => bound.axis === axis);
      if (!bounds.length) continue;
      const sizes = dims[axis].filter(value => bounds.every(bound => matchesValue(value, bound))).map(value => value / 1000);
      const label = {width: ["wide", "กว้าง"], height: ["high", "สูง"], depth: ["deep", "ลึก"], length: ["long", "ยาว"]}[axis];
      facts.push(t(sizes.join(" / ") + " m " + label[0], label[1] + " " + sizes.join(" / ") + " ม."));
    }
    let detail = evidence(product, scope.features, lang);
    if (!detail && scope.excluded.length) {
      detail = scope.excluded.some(id => colors.includes(id)) ? t(product.description, product.th) : t(product.material, product.materialTh);
    }
    if (!detail && /material|fabric|made (?:of|from)|วัสดุ|ทำจาก|หุ้มอะไร/.test(query)) detail = t(product.material, product.materialTh);
    if (!detail && /colou?rs?|finishes|สีอะไร|เฉดสี/.test(query)) detail = t(product.description, product.th);
    if (detail) facts.push(detail);
    return {productId: product.id, ...(product.variants && {variant: option.sku}),
      ...(facts.length && {detail: facts.join(" · ")})};
  });
  if (cards.length > 1) next.choices = cards;
  let text = comparing ? t("Compare these models.", "เทียบรุ่นที่เลือกได้เลย")
    : t(`${cards.length} catalog matches, starting with the lowest price.`, `พบ ${cards.length} รุ่น เรียงจากราคาต่ำสุด`);
  if (selected.length === 1) {
    const {product, option} = selected[0];
    text = [t(product.shortName, product.typeTh + " " + product.shortName),
      product.variants && t(option.label, option.labelTh), money(option.price),
      product.packSize > 1 && t(`set of ${product.packSize} chairs`, `ชุด ${product.packSize} ตัว`), cards[0].detail].filter(Boolean).join(" · ");
  }
  return {text, links: [], cards, answerInCard: cards.length === 1, context: next};
}
