import { href, tr } from "../../lib/site.js";

const designTypes = [
  { label:["TV walls", "ผนังทีวี"], pattern:/\b(?:tv|television|media)\s+(?:walls?|panels?|units?)\b|ผนัง(?:วาง)?ทีวี|ชุดวางทีวี/i },
  { label:["Storage cabinets", "ตู้เก็บของ"], pattern:/\bstorage\b|\b(?:study|corner) cabinet|\bwardrobe|ตู้(?:เก็บของ|เข้ามุม|เสื้อผ้า)|ช่องเก็บของ|ม้านั่งเก็บของ/i },
  { label:["Display shelves", "ชั้นโชว์"], pattern:/\bshel(?:f|ves|ving)\b|\bbookcases?\b|\bdisplay (?:cabinet|wall|column|ledge)|ชั้น(?:โชว์|หนังสือ|วางของ)|ตู้(?:โชว์|หนังสือ)/i },
  { label:["Room dividers", "ฉากกั้นห้อง"], pattern:/\b(?:room|timber|glass|wood) dividers?\b|\bpartitions?\b|\b(?:glass|folding) screens?\b|ฉาก(?:กั้น|กระจก)|ผนังกั้น|ระแนงกั้น/i },
];

const starter = /^(?:plan built[- ]?ins?|built[- ]?ins?|ปรึกษา(?:งาน)?บิวท์อิน|งานบิวท์อิน)[.!?\s]*$/i;
const browse = /\b(?:show|see|browse|pictures?|photos?|ideas?|examples?|designs?)\b|(?:ขอ)?ดู(?:รูป|ภาพ|แบบ|ตัวอย่าง)|ตัวอย่าง/i;

// Choose by the published title first. Captions can supply a match for a custom CMS title.
function matchingPhotos(photos, pattern) {
  const titled = photos.filter(photo => pattern.test(photo.name));
  const described = photos.filter(photo => !pattern.test(photo.name) && pattern.test(photo.description));
  return [...titled, ...described];
}

export function findBuiltInDesigns({lang, query, context, studyIds, builtInPhotos = []}) {
  const photos = !studyIds || studyIds.includes("builtin") ? builtInPhotos : [];
  const t = (en, th) => tr(lang, en, th);
  const allLabel = ["Browse design photos", "ดูรูปงานบิวท์อิน"];
  const active = context.topic === "built-in";
  const choose = label => ({label, question:label});
  const nextContext = active ? context : {topic:"built-in"};
  if (starter.test(query)) {
    const choices = designTypes.filter(type => matchingPhotos(photos, type.pattern).length)
      .map(type => choose(t(...type.label)));
    if (!choices.length && photos.length) choices.push(choose(t(...allLabel)));
    if (!choices.length) {
      choices.push(choose(t("How do I measure?", "วัดพื้นที่อย่างไร")), choose(t("What affects the quote?", "ประเมินราคายังไง")));
    }
    return {text:photos.length
      ? t("Which built-in design would you like to see? Choose a type or tell me about your room.", "อยากดูงานบิวท์อินแบบไหน? เลือกประเภทหรือบอกห้องที่อยากทำได้เลย")
      : t("What would you like to build? Tell me the room or the furniture you have in mind.", "อยากทำบิวท์อินห้องไหน หรืออยากทำตู้อะไร?"),
    links:choices, context:nextContext};
  }
  const exactType = designTypes.find(type => type.label.some(label => label.toLowerCase() === query));
  const type = exactType || (browse.test(query) && designTypes.find(type => type.pattern.test(query)));
  const all = allLabel.some(label => label.toLowerCase() === query);
  if (!type && !all) return null;
  if (!active && !exactType && !/built[- ]?in|บิวท์อิน/i.test(query)) return null;
  const matches = type ? matchingPhotos(photos, type.pattern) : photos;
  return {typeLabel:type && t(...type.label), designs:matches.slice(0, 3)};
}

export function builtInGalleryHref(lang, studyIds) {
  if (studyIds?.length === 0) return href(lang, "contact");
  return href(lang, "projects", !studyIds || studyIds.includes("builtin") ? { study: "builtin" } : {});
}
