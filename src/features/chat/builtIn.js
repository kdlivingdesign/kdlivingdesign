import { tr } from "../../lib/site.js";
import { consultationLink, contactChannels, enquiryEmail } from "../contact/channels.js";
import { builtInGalleryHref } from "./gallery.js";

const prompts = {
  room: ["Which room or furniture would you like built in?", "อยากทำบิวท์อินห้องไหน หรืออยากทำตู้อะไร?"],
  district: ["Which district and province is the project in?", "หน้างานอยู่อำเภอและจังหวัดไหน?"],
  dimensions: ["About how wide is the wall? A rough measurement with the unit is enough.", "ผนังที่จะทำบิวท์อินกว้างประมาณกี่เมตร?"],
  budget: ["Do you have a budget in mind?", "ตั้งงบไว้ประมาณเท่าไร?"],
};
const fields = Object.keys(prompts);
const labels = {
  room: ["Project", "งานที่ต้องการทำ"], district: ["Project location", "พื้นที่หน้างาน"],
  dimensions: ["Measurements", "ขนาดพื้นที่"], budget: ["Budget", "งบประมาณ"],
};
const builtIn = /built[ -]?ins?|\b(?:custom(?:[ -]made)?|bespoke|made[ -]to[ -]measure)\b|บิ[ว้][วลท์ต์]*อิน|บิล[ทต์]*อิน|สั่งทำ|ทำตามขนาด|ทำ(?:ตู้|ชั้น)/i;
const projects = [
  [/ตู้ครัว|ชุดครัว|เคาน์เตอร์ครัว|kitchen (?:units?|cabinets?|cabinetry|counter(?:top)?s?)/i, "Kitchen cabinets", "ตู้ครัว"],
  [/วอล์[กค]อิน|walk[ -]?in (?:wardrobe|closet)/i, "Walk-in closet", "ห้องแต่งตัวแบบวอล์กอิน"],
  [/ตู้เสื้อผ้า|wardrobes?|closets?/i, "Wardrobe", "ตู้เสื้อผ้า"],
  [/(?:ผนัง|ชั้น|ตู้|ชุด)(?:วาง)?ทีวี|(?:tv|television) (?:wall|units?|cabinets?)/i, "TV wall unit", "ชุดวางทีวี"],
  [/ตู้รองเท้า|shoe (?:cabinets?|storage|racks?)/i, "Shoe cabinet", "ตู้รองเท้า"],
  [/ชั้นหนังสือ|ตู้หนังสือ|bookcases?|bookshel(?:f|ves)/i, "Bookshelves", "ชั้นหนังสือ"],
  [/ตู้เก็บของ|storage cabinets?/i, "Storage cabinets", "ตู้เก็บของ"],
  [/ชั้นโชว์|display shel(?:f|ves|ving)/i, "Display shelves", "ชั้นโชว์"],
  [/ฉากกั้นห้อง|room dividers?|room partitions?/i, "Room dividers", "ฉากกั้นห้อง"],
];
const rooms = [
  [/ครัว|kitchen/i, "Kitchen", "ห้องครัว"], [/ห้องนอน|bedroom/i, "Bedroom", "ห้องนอน"],
  [/ห้องแต่งตัว|dressing room/i, "Dressing room", "ห้องแต่งตัว"],
  [/ห้องนั่งเล่น|ห้องรับแขก|living room|lounge/i, "Living room", "ห้องนั่งเล่น"],
  [/ห้อง(?:ทาน|รับประทาน)?อาหาร|dining room/i, "Dining room", "ห้องอาหาร"],
  [/ห้องทำงาน|ออฟฟิศ|office|study room/i, "Office", "ห้องทำงาน"],
  [/ห้องน้ำ|bathroom/i, "Bathroom", "ห้องน้ำ"],
];
// Bilingual district names: https://kkn.onab.go.th/th/content/category/detail/id/15/cid/17/iid/22034
const districts = [
  ["เมืองขอนแก่น", "Mueang Khon Kaen", "Muang Khon Kaen"], ["กระนวน", "Kranuan"],
  ["เขาสวนกวาง", "Khao Suan Kwang"], ["โคกโพธิ์ไชย", "Khok Pho Chai"], ["ชนบท", "Chonnabot"],
  ["ชุมแพ", "Chum Phae", "Chum Pae"], ["ซำสูง", "Sam Sung"], ["น้ำพอง", "Nam Phong"],
  ["โนนศิลา", "Non Sila"], ["บ้านไผ่", "Ban Phai"], ["บ้านฝาง", "Ban Fang"], ["บ้านแฮด", "Ban Haet"],
  ["เปือยน้อย", "Pueai Noi"], ["พระยืน", "Phra Yuen"], ["พล", "Phon"], ["ภูผาม่าน", "Phu Pha Man"],
  ["ภูเวียง", "Phu Wiang"], ["มัญจาคีรี", "Mancha Khiri"], ["เวียงเก่า", "Wiang Kao", "Waeng Kao"],
  ["แวงน้อย", "Waeng Noi"], ["แวงใหญ่", "Waeng Yai"], ["สีชมพู", "Si Chomphu"],
  ["หนองนาคำ", "Nong Na Kham"], ["หนองเรือ", "Nong Ruea"], ["หนองสองห้อง", "Nong Song Hong"],
  ["อุบลรัตน์", "Ubolratana", "Ubolrat", "Ubon Rat"],
];
const districtNames = districts.map(([th, en, ...aliases]) => {
  const roman = [en, ...aliases].map(name => name.replaceAll(" ", "[ -]?")).join("|");
  // Some district names are also ordinary Thai words, including the colour pink.
  const thai = ["สีชมพู", "พล", "ชนบท"].includes(th)
    ? "(?:(?:อำเภอ|อ[.]|อยู่|หน้างานที่|ที่)\\s*" + th + "|^" + th + "(?:ครับ|ค่ะ)?$)"
    : th;
  return { th, en, pattern: new RegExp(thai + "|\\b(?:" + roman + ")\\b", "i") };
});

const thaiNumber = "(?:ศูนย์|หนึ่ง|เอ็ด|สอง|ยี่|สาม|สี่|ห้า|หก|เจ็ด|แปด|เก้า|สิบ|ร้อย|พัน|หมื่น|แสน|ล้าน)+";
const amount = "(?:\\d[\\d,]*(?:[.]\\d+)?\\s*(?:หมื่น|พัน|แสน|ล้าน|thousand|million|k\\b)?|" + thaiNumber + ")";
const range = amount + "(?:\\s*(?:[-–—]|ถึง|to)\\s*(?:(?:฿|thb)\\s*)?" + amount + ")?";
const currency = "(?:baht|บาท|thb)";
const budgetPattern = new RegExp(
  "(?:งบ(?:ประมาณ)?(?:เป็น)?|\\bbudget(?:\\s+(?:of|is|to))?)\\s*[:=]?\\s*((?:ประมาณ|ไม่เกิน|ราว|around|about|up to|under)?\\s*(?:฿|thb)?\\s*" + range + "\\s*" + currency + "?)" +
  "|((?:฿|thb)\\s*" + range + "|"+ range + "\\s*" + currency + ")", "i"
);
const units = "(?:เซนติเมตร|มิลลิเมตร|เมตร|ซม[.]?|มม[.]?|ม(?:[.]|(?![ก-๙]))|cm\\b|mm\\b|m\\b|met(?:re|er)s?\\b|feet\\b|ft\\b|inches\\b)";
const number = "(?:\\d+(?:[.]\\d+)?|" + thaiNumber + ")";
const measure = number + "\\s*" + units;
const dimensionPattern = new RegExp(
  "(?:" + number + "\\s*(?:" + units + ")?\\s*(?:[x×*]|by|คูณ)\\s*){1,2}" + measure +
  "|(?:(?:กว้าง|ยาว|ลึก|สูง|width|height|depth)\\s*)?" + measure + "(?:\\s*(?:wide|long|high|deep|tall))?", "gi"
);
const skip = /^(?:ข้าม(?:ไปก่อน)?|(?:ยัง)?ไม่(?:รู้|ทราบ|แน่ใจ|ได้วัด|ได้ตั้งงบ)|ไม่มีงบในใจ|skip(?: for now)?|(?:i['’]m )?not (?:sure|yet)|i (?:don't|don’t|do not) know|unknown)(?:นะ|ครับ|ค่ะ|คะ|[.!?\s])*$/i;
const question = /[?？]|ไหม|มั้ย|หรือเปล่า|อย่างไร|ยังไง|เท่าไ[รห]|^(?:what|how|where|why|can |do |does |when |is |are )/i;
const commercial = /(?:ราคา|ประเมิน|ค่าใช้จ่าย|ผ่อน|ชำระ|มัดจำ|รับประกัน|กี่วัน|นานไหม|คิดยังไง|ราคาเท่า|quotation|estimate|quote|cost|how much|deposit|payment|lead time|how long|schedule|warranty)/i;

function readRoom(text, lang) {
  const project = projects.find(([pattern]) => pattern.test(text));
  const room = rooms.find(([pattern]) => pattern.test(text));
  const translated = entry => tr(lang, entry[1], entry[2]);
  if (project && room && !(project === projects[0] && room === rooms[0])) {
    return translated(room) + " · " + translated(project);
  }
  return project || room ? translated(project || room) : "";
}

function readDistrict(text, lang) {
  const named = districtNames.find(({pattern}) => pattern.test(text));
  const thai = text.match(/(?:อำเภอ|อ[.])\s*([ก-๙]+?)(?=\s|[,?]|(?:จังหวัด|จ[.]|ครับ|ค่ะ|งบ|ขนาด|ที่|ต้องการ)|$)/);
  if (thai && !/^(?:ไหน|ใด|อะไร|และ)$/.test(thai[1])) {
    const province = text.match(/(?:จังหวัด|จ[.])\s*([ก-๙]+?)(?=\s|[,?]|(?:ครับ|ค่ะ|งบ|ขนาด)|$)/);
    const district = named ? tr(lang, named.en, named.th) : thai[1];
    if (province) return district + " จ." + province[1];
    if (district !== "เมือง") return district;
  }
  if (named) return tr(lang, named.en, named.th);
  const city = text.match(/\b((?:mueang|muang) (?!(?:district|province)\b)[a-z-]+(?: (?!with\b|district\b|province\b|for\b|budget\b|is\b)[a-z-]+)?)/i);
  if (city) return city[1];
  return "";
}

export function isBuiltInRequest(text, allowImplicitProject = true) {
  return builtIn.test(text) || (allowImplicitProject && projects.some(([pattern]) => pattern.test(text)));
}

export function answerBuiltIn({lang, text, context = {}, contacts = contactChannels(lang), studyIds}) {
  const t = (en, th) => tr(lang, en, th);
  const input = String(text ?? "").normalize("NFC").replace(/[๐-๙]/g, ch => ch.charCodeAt(0) - 0xe50).trim().slice(0, 500);
  const active = context.topic === "built-in";
  if (!isBuiltInRequest(input) && !active) return null;
  const brief = {};
  for (const key of [...fields, "details"]) {
    const value = active && context.brief?.[key];
    if (typeof value === "string" && value.trim()) brief[key] = value.slice(0, key === "details" ? 750 : 80);
  }
  // Answers can be regenerated after a visitor switches the website language.
  if (brief.room) brief.room = readRoom(brief.room, lang) || brief.room;
  if (brief.district) brief.district = readDistrict(brief.district, lang) || brief.district;
  const skipped = new Set(active && Array.isArray(context.skipped) ? context.skipped : []);
  const waiting = fields.find(field => !brief[field] && !skipped.has(field));
  const correction = input.split(/เปลี่ยนเป็น|แก้เป็น|ที่ถูกคือ|จริง\s*ๆ\s*(?:คือ|เป็น)|\b(?:actually|i meant|correction)[:,]?\s*/i).at(-1).trim();
  const room = readRoom(correction, lang);
  const district = readDistrict(correction, lang);
  const price = correction.match(budgetPattern);
  const dimensions = correction.match(dimensionPattern);
  const values = {
    room, district, dimensions: dimensions?.join(" × "),
    budget: price && (price[1] || price[2]).trim(),
  };
  if (context.measurementNumber && waiting === "dimensions" && new RegExp("^" + units + "$", "i").test(input)) {
    values.dimensions = context.measurementNumber + " " + input;
  }
  if (waiting === "budget" && !values.budget && new RegExp("^" + range + "$", "i").test(input)) values.budget = input;
  const freeAnswer = active && !room && !district && !dimensions && !price && !question.test(input) && !skip.test(input) && !commercial.test(input);
  if (waiting === "room" && freeAnswer && !isBuiltInRequest(input) && !/^(?:ok|thank|thanks|hello|hi|ขอบคุณ|สวัสดี|โอเค)/i.test(input)) {
    values.room = input.replace(/(?:นะครับ|นะคะ|ครับ|ค่ะ)$/, "").trim();
  }
  if (waiting === "district" && freeAnswer && !isBuiltInRequest(input)) {
    const place = input.match(/^(?:(?:หน้างานอยู่|อยู่(?:ที่)?|district(?: is)?|(?:we’re|we are|i’m|i am|located) in|in)\s*)?([\p{L}\p{M}][\p{L}\p{M} ,.'-]{0,65})$/iu);
    if (place && !/^(?:ขอนแก่น|khon kaen|(?:อำเภอ)?เมือง|(?:mueang|muang)(?: district)?|ok|thanks?|thank you|โอเค|ขอบคุณ)(?:ครับ|ค่ะ)?$/i.test(place[1])) values.district = place[1].trim();
  }
  for (const field of fields) {
    if (values[field]) {
      brief[field] = values[field].slice(0, 80);
      skipped.delete(field);
    }
  }
  if (active && waiting && skip.test(input)) skipped.add(waiting);
  // Keep specific preferences in the visitor's own words for the showroom.
  if (/อยากเก็บ|อยากได้สี|ต้องการสี|อยากเพิ่ม|เก็บของ|สี(?:ขาว|ดำ|ไม้|ชมพู)|ลายไม้|มินิมอล|oak|painted|finish|prefer|storage for|shelves for/i.test(input) || (commercial.test(input) && question.test(input))) {
    brief.details = [...new Set([brief.details, input].filter(Boolean))].join("\n").slice(0, 750);
  }
  const next = fields.find(field => !brief[field] && !skipped.has(field));
  const summary = fields.filter(field => brief[field]).map(field => t(...labels[field]) + " · " + brief[field]).join("\n");
  const lines = [];
  if (/วัด(?:อะไร|ตรงไหน|ยังไง|อย่างไร)|วิธีวัด|how (?:do i|to|should i) measure|what (?:measurements|dimensions) (?:do|should)/i.test(input)) {
    lines.push(t("Measure the wall's width and height. Mark doors, windows and outlets.", "วัดความกว้างและความสูงของผนัง จดตำแหน่งประตู หน้าต่าง และปลั๊กไฟ"));
  } else if (commercial.test(input) && (!price || question.test(input))) {
    lines.push(t("The showroom can confirm pricing and timing after reviewing your project.", "โชว์รูมจะประเมินราคาและระยะเวลาจากรายละเอียดงาน"));
  }
  if (summary) lines.push(summary);
  const enquiry = consultationLink(lang, contacts, {topic:"built-in"});
  const canPrepareEmail = enquiry.draft && enquiryEmail(contacts);
  lines.push(next ? t(...prompts[next]) : canPrepareEmail ? t("You can review these details before emailing the showroom.", "ตรวจรายละเอียดได้ก่อนส่งอีเมลถึงโชว์รูม") : t("Contact the showroom to discuss the details.", "ติดต่อโชว์รูมเพื่อคุยรายละเอียด"));
  const measurementNumber = waiting === "dimensions" && !values.dimensions && /^\d+(?:[.]\d+)?$/.test(input) ? input : null;
  if (measurementNumber) {
    lines[lines.length - 1] = t("What unit is that? For example, 3 m or 300 cm.", "ใช้หน่วยอะไร? เช่น 3 เมตร หรือ 300 ซม.");
  }
  const label = canPrepareEmail ? t("Prepare email", "เตรียมอีเมล") : t("Contact the showroom", "ติดต่อโชว์รูม");
  const contact = {label, ...enquiry, ...(enquiry.draft && {brief})};
  const links = [contact];
  if (studyIds?.length !== 0) {
    const gallery = {href:builtInGalleryHref(lang, studyIds),
      label:!studyIds || studyIds.includes("builtin") ? t("See built-in designs", "ดูแบบบิวท์อิน") : t("See room photos", "ดูตัวอย่างห้อง")};
    if (next === "room") links.unshift(gallery);
    else links.push(gallery);
  }
  if (next === "dimensions" || next === "budget") {
    const name = t("Skip for now", "ข้ามไปก่อน");
    links.push({label:name, question:name});
  }
  return {text:lines.join("\n\n"), links, context:{topic:"built-in", brief, skipped:[...skipped], ...(measurementNumber && {measurementNumber})}};
}
