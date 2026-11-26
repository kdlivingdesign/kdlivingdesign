import { getStartingVariant, products as initialProducts } from "../../lib/products.js";
import { href, money, tr } from "../../lib/site.js";
import { contactChannels, consultationLink, enquiryEmail } from "../contact/channels.js";
import { matchesCatalogType, normalizeShoppingText, searchCatalog } from "./catalogSearch.js";
import { answerBuiltIn, isBuiltInRequest } from "./builtIn.js";
import { builtInGalleryHref, findBuiltInDesigns } from "./gallery.js";

const types = [
  [/โซฟา|\b(?:sofas?|couch(?:es)?)\b/, "โซฟา"],
  [/โต๊ะกลาง|โต๊ะกาแฟ|\bcoffee tables?\b/, "โต๊ะกลาง"],
  [/เก้าอี้(?:โต๊ะ)?(?:กินข้าว|ทานข้าว|รับประทานอาหาร|อาหาร)|\bdining(?: room)? chairs?\b/, "เก้าอี้อาหาร"],
  [/สตูล|\bstools?\b/, "สตูล"],
  [/โต๊ะ(?:กินข้าว|ทานข้าว|รับประทานอาหาร|อาหาร)|\bdining tables?\b/, "โต๊ะอาหาร"],
  [/เก้าอี้(?:เดี่ยว|พักผ่อน|หมุน)|อาร์มแชร์|\b(?:armchairs?|(?:lounge|accent|swivel) chairs?)\b/, "เก้าอี้เดี่ยว"],
  [/เก้าอี้|\bchairs?\b/, "เก้าอี้"],
  [/(?:ตู้|โต๊ะ)ข้างเตียง|\b(?:night[ -]?stands?|bedside (?:tables?|cabinets?))\b/, "ข้างเตียง"],
  [/โต๊ะ(?:เครื่องแป้ง|แต่งหน้า)|\b(?:dressing tables?|vanit(?:y|ies)(?: tables?)?)\b/, "โต๊ะเครื่องแป้ง"],
  [/ตู้(?:วาง)?ทีวี|ชั้นวางทีวี|\b(?:(?:tv|television) (?:stands?|units?|cabinets?|consoles?)|media consoles?)\b/, "ตู้วางทีวี"],
  [/ตู้(?:เก็บ)?รองเท้า|\bshoe (?:cabinets?|storage|racks?)\b/, "ตู้รองเท้า"],
  [/โต๊ะวาง(?:ต้นไม้|กระถาง)|ชั้นวางต้นไม้|\bplant (?:stands?|tables?)\b/, "โต๊ะวางต้นไม้"],
  [/เตียง|\bbeds?\b/, "เตียง"],
  [/โต๊ะข้าง|\b(?:side|end) tables?\b/, "โต๊ะข้าง"],
  [/โต๊ะทำงาน|\bdesks?\b/, "โต๊ะทำงาน"],
];
const roomTerms = [
  [/ห้องนั่งเล่น|ห้องรับแขก|\bliving(?: room)?\b/, "Living"],
  [/ห้องอาหาร|ห้องทานข้าว|\bdining(?: room)?\b/, "Dining"],
  [/ห้องนอน|\bbedrooms?\b/, "Bedroom"],
];
const aliases = {
  "creamy-senbei-sofa": /senbei|เซนเบ|เซมเบ/,
  "combination-coffee-table": /combination|คอมบิเนชัน/,
  "old-money-dining-table": /old money|marquetry|มาร์เกตรี/,
  "bauhaus-leather-bed": /bauhaus|เบาเฮาส์/,
  "lamb-wool-single-chair": /wakakusa|lamb wool (?:single )?chair|วากากุสะ/,
  "curved-rounded-sofa": /\b(?:curved|rounded) sofa|curved rounded|โซฟาโค้ง/,
};
const sizeWords = /dimensions?|\b(?:sizes?|width|height|depth|how (?:wide|tall|deep|big)|measurements?)\b|ขนาด|กว้าง|สูง|ลึก|ยาว/;
const materialWords = /materials?|fabric|leather|wood|made (?:of|from)|วัสดุ|ทำจาก|ทำด้วย|เนื้อผ้า|หุ้มอะไร|หนังแท้|ไม้จริง/;
const priceWords = /prices?|cost|how much|ราคา|กี่บาท|เท่าไหร่|เท่าไร/;
const serviceWords = /\bservice areas?|\b(?:areas?|regions?|provinces?) (?:do you|you) (?:serve|cover|service)|where do you (?:work|serve|operate|install|offer|take (?:on )?projects)|\b(?:work|operate) (?:in|outside)|\b(?:serve|cover)\b|รับงาน(?:ที่|ใน|นอก|จังหวัด|พื้นที่|ภาค|ต่างจังหวัด)|(?:ให้บริการ|ทำงาน)(?:ที่ไหน|ใน|นอก|ภาค|จังหวัด|ต่างจังหวัด)|พื้นที่(?:ให้บริการ|บริการ|รับงาน)|บริการ(?:ครอบคลุม|ใน|ที่|ภาค)|ต่างจังหวัด/;
const locationWords = /address|location|located|directions?|\bmaps?\b|how (?:do|can) i get (?:there|to)|where (?:are you|is (?:the|your) (?:showroom|store|shop))|พิกัด|แผนที่|โลเคชั[น่]|ที่อยู่|ที่ตั้ง|อยู่(?:ที่ไหน|ตรงไหน|ไหน)|ไปยังไง|เดินทาง/;
const visitWords = /opening|hours|\b(?:visit|appointment)\b|(?:showroom|store|shop|you) (?:open|close)|เปิด(?:กี่|วัน|ไหม|ทำการ|บริการ)|ปิด(?:กี่|วัน|ไหม)|เวลาเปิด|เวลาปิด|กี่โมง|นัดชม/;
const emailWords = /\be-?mails?\b|(?:อี)?เมล/;
const facebookWords = /\b(?:facebook|fb)\b|เฟ[ซส](?:บุ๊ก|บุ๊ค)?|เพจ/;
const lineWords = /\bline\b|ไลน์/;
const phoneWords = /\b(?:calls?|phones?|telephone|tel)\b|โทร|เบอร์/;
const contactWords = /contact|human|staff|salesperson|\b(?:agent|person)\b|ติดต่อ|พนักงาน|แอดมิน|เจ้าหน้าที่/;
const headOfficeWords = /\b(?:head\s*office|head\s*quarters?|hq|bangkok office|where is your office)\b|สำนักงาน(?:ใหญ่|อยู่|ตั้ง)|ออฟฟิศใหญ่/;
const stockLocationWords = /\b(?:warehouse|distribution (?:hub|cent(?:er|re))|dispatch(?:ed)? from|ship(?:ped)? from)\b|(?:stock|goods|items?|products?|furniture|inventory).{0,24}(?:located|stored|kept|based)|where (?:is|are|do you (?:keep|store)) (?:your |the )?(?:inventory|stock|goods|furniture|products?)|(?:สินค้า|สต็อก|สต๊อก|ของ)(?:ของร้าน)?(?:อยู่|เก็บ|มาจาก|ส่งจาก)|คลังสินค้า|ศูนย์(?:กลาง|กระจายสินค้า)|ฐานกระจายสินค้า|ส่ง(?:สินค้า)?จาก(?:ไหน|ที่ไหน)/;
const orderWords = /\b(?:buy|purchase|how (?:can|do|to).{0,18}order|where.{0,18}order|order online|ordering|sales channels?)\b|สั่งซื้อ|ซื้อ(?:ได้)?(?:ที่ไหน|ทางไหน|ยังไง|อย่างไร|ผ่าน|ออนไลน์)|สั่ง(?:ออนไลน์|ทางไหน|ผ่าน|ทางเว็บ)|ช่องทาง(?:สั่ง|ซื้อ|ขาย)|ขาย(?:ทางไหน|ผ่าน|ออนไลน์)/;
const deliveryWords = /\b(?:deliver(?:y|ies|ed|ing)?|ship(?:ping|ped)?|distribution|distribut(?:e|ing))\b|จัดส่ง|ส่งฟรี|ขนส่ง|กระจายสินค้า|ส่ง(?:สินค้า|ของ|ไป|ถึง|ให้|ภาค|ทางเหนือ|อีสาน|ทั่ว|ต่างจังหวัด|จังหวัด)|มีบริการส่ง|ส่ง.{0,28}(?:ไหม|มั้ย|หรือเปล่า|ที่ไหน)/;
const distributionRegions = /\b(?:northern|northeastern|north[ -]?east|north|isaan|isan)\b|ภาคเหนือ|ภาคตะวันออกเฉียงเหนือ|อีสาน/;
const pickupWords = /\b(?:pick[ -]?up|collect (?:it|this|my order|in person))\b|(?:รับ|ไปรับ)(?:สินค้า|ของ)(?:เอง|ที่|ได้ที่)|รับเอง/;
const commercialWords = /in stock|availability|available|deliver|shipping|warranty|\b(?:return|exchange|refund)s?\b|discount|deposit|payment|lead time|inventory|stock|มีของ|พร้อมส่ง|สต๊อก|สต็อก|จัดส่ง|ส่งของ|ส่งฟรี|มีบริการส่ง|รับประกัน|กี่วัน|ส่วนลด|ผ่อน|ชำระ|มัดจำ|เปลี่ยนสินค้า|คืน(?:เงิน|ของ|สินค้า)/;
const furnitureWords = /เฟอร์นิเจอ|แคตตาล็อก|สินค้า|ขายอะไร|furniture|products?|catalog|collection|pieces|shopping/;
const finishWords = /\b(?:colou?rs?|finishes|finish|walnut|natural wood)\b|สีอะไร|เฉดสี|วอลนัท|สีไม้/;
const galleryWords = /\b(?:galler(?:y|ies)|photos?|projects|examples?|displays?)\b|แกลเลอรี|ดูรูป|ดูภาพ|รูปห้อง|ภาพห้อง|ตัวอย่างห้อง|ตัวอย่าง(?:งาน)?บิว|ผลงาน/;

function namedProducts(query, products) {
  const identifiers = query.match(/[a-z0-9]+(?:-[a-z0-9]+)*/g) || [];
  const mentionsBudget = /budget|under|below|ไม่เกิน|งบ|บาท|baht|฿/.test(query);
  const numericModel = /\bsku\b|model|รหัส|รุ่น|^\d+$/.test(query) ||
    (!mentionsBudget && (priceWords.test(query) || sizeWords.test(query) || materialWords.test(query)));
  return products.filter(product =>
    [product.sku, ...(product.variants || []).map(option => option.sku)].some(sku =>
      identifiers.includes(sku.toLowerCase()) && (numericModel || /\D/.test(sku)))
    || [product.id, product.name, product.shortName].some(name => query.includes(name.toLowerCase()))
    || aliases[product.id]?.test(query)
  );
}

function selectedVariant(product, query, context) {
  const options = product.variants || [];
  const size = /\b(?:small|smaller)\b|เล็ก/.test(query) ? "small"
    : /\b(?:large|larger|big)\b|ใหญ่/.test(query) ? "large" : null;
  const tokens = query.match(/[a-z0-9]+(?:-[a-z0-9]+)*/g) || [];
  return options.find(option => tokens.includes(option.sku.toLowerCase()))
    || options.find(option => size && option.label.toLowerCase().includes(size))
    || options.find(option => context.productId === product.id && option.sku === context.variant);
}

function ask(label, question = label) { return { label, question }; }

export function answerQuestion({ lang, text, context = {}, products = initialProducts, contacts = contactChannels(lang), studyIds, builtInPhotos }) {
  const t = (en, th) => tr(lang, en, th);
  const query = normalizeShoppingText(text);
  const detail = (product, variant) => ({ id: product.id, ...(variant && { variant: variant.sku }) });
  const contactLink = { label: t("Contact options", "ช่องทางติดต่อ"), href: href(lang, "contact") };
  const handoff = (params, label = t("Ask the showroom", "สอบถามโชว์รูม")) => ({label, ...consultationLink(lang, contacts, params)});
  const facebook = contacts.find(c => c.type === "facebook");
  const planBuiltIns = ask(t("Plan built-ins", "ปรึกษางานบิวท์อิน"));
  const projectEnquiry = handoff({topic: "built-in"}, t("Ask the showroom", "สอบถามโชว์รูม"));
  const builtInLink = {...projectEnquiry, ...(projectEnquiry.draft && context.brief && {brief: context.brief})};
  const catalog = { label: t("Browse furniture", "ดูเฟอร์นิเจอร์"), href: href(lang, "products") };
  const reply = (text, links, nextContext = {}) => ({ text, links, context: nextContext });
  const name = product => t(product.shortName, product.typeTh + " " + product.shortName);
  if (/^(?:hello|hi|hey|good (?:morning|afternoon|evening)|สวัสดี|หวัดดี)(?:\s*(?:ค่ะ|ครับ|คะ|there))?[.!?\s]*$/.test(query)) {
    return reply(t("Hello! What would you like to know?", "สวัสดีค่ะ อยากสอบถามเรื่องอะไร?"),
      [ask(t("Find furniture", "หาเฟอร์นิเจอร์")), planBuiltIns], context);
  }
  if (/^(?:thanks(?: a lot)?|thank you(?: very much)?|ขอบคุณ(?:มาก)?)(?:\s*(?:นะ)?(?:ค่ะ|ครับ|คะ))?[.!\s]*$/.test(query)) {
    return reply(t("You’re welcome.", "ยินดีค่ะ"), [], context);
  }
  const browsePrompt = () => reply(
    t("What are you looking for? Enter a model, room or budget in baht.",
      "กำลังหาเฟอร์นิเจอร์อะไร? บอกชื่อรุ่น ห้อง หรืองบประมาณได้เลย"),
    [ask(t("Sofas", "โซฟา")), ask(t("Dining tables", "โต๊ะอาหาร")), ask(t("Beds", "เตียง")), catalog]
  );
  const exacts = namedProducts(query, products);
  const ordinal = [/\bfirst\b|(?:ตัว|รุ่น|อัน)(?:แรก|ที่\s*(?:1|หนึ่ง))/, /\bsecond\b|(?:ตัว|รุ่น|อัน)ที่\s*(?:2|สอง)/,
    /\bthird\b|(?:ตัว|รุ่น|อัน)ที่\s*(?:3|สาม)/].findIndex(pattern => pattern.test(query));
  const choice = context.choices?.[ordinal];
  if (choice && !exacts.length) {
    const picked = products.find(product => product.id === choice.productId);
    if (picked) exacts.push(picked);
  }
  const exact = exacts[0];
  const previous = products.find(product => product.id === context.productId);
  const type = types.find(([pattern]) => pattern.test(query))?.[1];
  const room = roomTerms.find(([pattern]) => pattern.test(query))?.[1];
  const table = /\btables?\b|โต๊ะ/.test(query);
  const readyMade = /ready[ -]made|freestanding|off[ -]the[ -]shelf|ลอยตัว|สำเร็จรูป|ในแคตตาล็อก/.test(query);
  const allowImplicitProject = !exact && (!type || (context.topic === "built-in" && !readyMade));
  const isBuiltIn = isBuiltInRequest(text, allowImplicitProject);
  const projectFollowUp = context.topic === "built-in" && !exact && !type && !table && !furnitureWords.test(query);
  const planning = isBuiltIn || projectFollowUp;
  const projectContext = context.topic === "built-in" ? context : {topic: "built-in"};
  const candidates = products.filter(product => matchesCatalogType(product, type, table) && (!room || product.category === room));
  const scoped = exact || ((room || type) && candidates.length === 1 ? candidates[0] : null);
  const pointsToPiece = /\b(?:this|that|its|it)\b|(?:รุ่น|โต๊ะ|ตัว|โซฟา|เตียง|เก้าอี้)(?:ตัว|รุ่น)?นี้/.test(query);
  const sizeChoice = /\b(?:small|smaller|large|larger|big)\b|เล็ก|ใหญ่/.test(query);
  const refersToPrevious = (!room && !type && !table) || pointsToPiece || (sizeChoice && previous?.variants?.length);
  const current = planning ? null : scoped || (candidates.includes(previous) && refersToPrevious ? previous : null);
  const variant = current && (selectedVariant(current, query, choice || context)
    || (context.fromProductPage && current === previous ? getStartingVariant(current) : null));
  const productContext = current ? {productId: current.id, ...(variant && {variant: variant.sku})} : {};
  const nextContext = planning ? projectContext : current ? productContext : context;
  const catalogQuery = {lang, query, context, exacts, type, room, table, current, variant, sizeChoice, products, handoff};

  const asksHeadOffice = headOfficeWords.test(query);
  const asksStockLocation = stockLocationWords.test(query);
  const asksPickup = pickupWords.test(query);
  const inRegion = distributionRegions.test(query);
  const asksServiceArea = serviceWords.test(query);
  const explicitDelivery = deliveryWords.test(query.replaceAll("พร้อมส่ง", ""));
  const projectCoverage = planning && !explicitDelivery && (
    asksServiceArea || /\b(?:install|(?:do|can) you (?:offer|do|take|fit)).{0,45}\b(?:in|near|outside)\b|(?:ติดตั้ง|รับทำ|รับงาน|มีบริการ|ให้บริการ).{0,32}(?:ที่ไหน|แถวไหน|จังหวัด|นอก|ภาค|อีสาน|ไหม|มั้ย)|บิวท์อิน(?:ที่ไหน|จังหวัดไหน)/.test(query) ||
    (inRegion && /available|\b(?:do|can) you\b|มีบริการ|ไหม|มั้ย/.test(query))
  );
  const asksDelivery = explicitDelivery || (!planning && current && inRegion && asksServiceArea);
  const asksOrder = orderWords.test(query) && !isBuiltIn;
  if (asksHeadOffice || asksStockLocation || asksPickup || asksDelivery || asksOrder) {
    const lines = [];
    const links = [];
    if (asksHeadOffice) lines.push(t("Our head office is in Bangkok.", "สำนักงานใหญ่ของเราอยู่ที่กรุงเทพฯ"));
    if (asksStockLocation || asksPickup) {
      lines.push(t("We keep our furniture in Khon Kaen city.", "สินค้าอยู่ในตัวเมืองขอนแก่น"));
    }
    if (asksDelivery) {
      lines.push(t("We ship from Khon Kaen to northern and northeastern Thailand (Isan). Send your district, province and postcode so the showroom can confirm delivery availability and the fee for your address.",
        "เราจัดส่งเฟอร์นิเจอร์จากขอนแก่นไปภาคเหนือและภาคอีสาน แจ้งอำเภอ จังหวัด และรหัสไปรษณีย์ เพื่อให้โชว์รูมยืนยันพื้นที่จัดส่งและค่าจัดส่งตามที่อยู่ของคุณ"));
    }
    if (asksPickup) lines.push(t("Contact our team before travelling to confirm availability and the pickup location.",
      "สอบถามรุ่นที่มีและจุดรับสินค้ากับทีมงานก่อนเดินทาง"));
    if (asksOrder) {
      lines.push(consultationLink(lang, contacts).draft && enquiryEmail(contacts)
        ? t("Choose a model on this website and prepare an email to ask about price and delivery.", "เลือกรุ่นบนเว็บไซต์ แล้วเตรียมอีเมลสอบถามราคาและการจัดส่ง")
        : t("Choose a model and contact the team with your postcode to confirm the price and delivery.", "เลือกรุ่นแล้วแจ้งรหัสไปรษณีย์กับทีมงาน เพื่อเช็กราคาและการจัดส่ง"));
      if (facebook) lines.push(t("You can also order through our Facebook Page.", "สั่งซื้อผ่านเพจ Facebook ได้เช่นกัน"));
      if (facebook) links.push({label: t("Open Facebook page", "เปิดเพจ Facebook"), href: facebook.url});
    }
    if (current || asksPickup || asksDelivery || asksOrder) {
      const params = current ? detail(current, variant || getStartingVariant(current)) : {topic: "furniture"};
      links.unshift(handoff(asksDelivery ? { ...params, topic: "delivery" } : params, t("Ask the showroom", "สอบถามโชว์รูม")));
    }
    links.push(contactLink);
    return reply(lines.join("\n"), links, nextContext);
  }
  if (commercialWords.test(query) && !planning && !asksServiceArea) {
    if ((type || room || table) && /in stock|available|stock|มีของ|พร้อมส่ง|สต๊อก|สต็อก/.test(query)) {
      const results = searchCatalog(catalogQuery);
      if (results?.cards?.length) {
        const match = results.cards.length === 1 ? results.cards[0] : null;
        const params = match ? {id: match.productId, ...(match.variant && {variant: match.variant})} : {topic:"furniture"};
        return {...results, answerInCard: false,
          text: t("These are catalog matches. Ask the showroom to confirm stock.", "พบรุ่นที่ตรงในแคตตาล็อก เช็กสต็อกกับโชว์รูมได้"),
          links: [handoff(params, t("Check stock", "สอบถามสต็อก"))]};
      }
    }
    const params = current ? detail(current, variant || getStartingVariant(current)) : {topic: "furniture"};
    const subject = current ? name(current) : "";
    const policy = /return|exchange|refund|warranty|คืน|เปลี่ยนสินค้า|รับประกัน/.test(query);
    const subjectEn = subject ? " for " + subject : "";
    const subjectTh = subject ? "รุ่น " + subject : "สินค้า";
    let message = t(`Ask the showroom about stock, delivery or payment${subjectEn}. For delivery, include your district.`,
      `สอบถามโชว์รูมเรื่องสต็อก การจัดส่ง หรือการชำระเงินของ${subjectTh} หากต้องการให้จัดส่ง ให้แจ้งอำเภอด้วย`);
    if (policy) {
      message = t("Ask the showroom about warranties, returns or exchanges. Include the model name.",
        "แจ้งชื่อรุ่นกับโชว์รูมเพื่อสอบถามเรื่องประกัน การเปลี่ยน หรือคืนสินค้า");
    }
    return reply(message, [handoff(params), contactLink], nextContext);
  }
  const wantsEmail = emailWords.test(query);
  const wantsFacebook = facebookWords.test(query);
  const wantsLine = lineWords.test(query);
  const wantsPhone = phoneWords.test(query);
  const wantsDirections = locationWords.test(query.replace(/(?:e-?mail\s+address|ที่อยู่อีเมล(?:์)?)/g, ""));
  const wantsVisit = visitWords.test(query);
  const genericContact = !(wantsEmail || wantsFacebook || wantsLine || wantsPhone || wantsDirections || wantsVisit)
    && (contactWords.test(query) || /^showroom[?!.]*$/.test(query));
  if (genericContact || wantsDirections || wantsVisit || wantsEmail || wantsFacebook || wantsLine || wantsPhone) {
    const lines = [];
    const links = [];
    if (wantsVisit) lines.push(t("Contact the showroom to confirm opening hours before visiting.", "นัดเวลาและยืนยันสถานที่กับโชว์รูมก่อนเดินทาง"));
    const requested = { map: wantsDirections, line: wantsLine, facebook: wantsFacebook, email: wantsEmail, phone: wantsPhone || wantsVisit };
    for (const item of contacts) {
      if (!genericContact && !requested[item.type]) continue;
      if (item.detail) lines.push(item.label + " · " + item.detail);
      const label = item.type === "phone" ? item.label + " " + item.detail
        : item.type === "facebook" && item.label === "Facebook" ? t("Open Facebook page", "เปิดเพจ Facebook") : item.label;
      links.push({ label, href: item.url });
    }
    if (!lines.length) lines.push(t("See the available contact options.", "ดูช่องทางติดต่อที่เปิดให้บริการ"));
    if (current) links.push(handoff(detail(current, variant || getStartingVariant(current)), t("Ask about this model", "สอบถามรุ่นนี้")));
    else if (isBuiltIn || projectFollowUp) links.push(builtInLink);
    links.push(contactLink);
    return reply(lines.join("\n"), links, nextContext);
  }
  if (projectCoverage || (!planning && asksServiceArea && !exact && !type && !room && !table &&
      !furnitureWords.test(query) && !/งบ|budget|บาท|฿/.test(query))) {
    return reply(t("We design and install built-ins in northern and northeastern Thailand (Isan). Which district and province is your project in, and which room do you have in mind?",
      "เรารับออกแบบและติดตั้งบิวท์อินในภาคเหนือและภาคอีสาน แจ้งอำเภอ จังหวัด และห้องที่ต้องการทำได้เลย"), [builtInLink, contactLink], projectContext);
  }
  const browsing = findBuiltInDesigns({lang, query, context, studyIds, builtInPhotos});
  if (browsing?.links) return browsing;
  if (browsing) {
    const contextWithRoom = {...projectContext, brief:{...projectContext.brief,
      ...(browsing.typeLabel && {room:browsing.typeLabel})}};
    const project = answerBuiltIn({lang, text:browsing.typeLabel ? text : "", context:contextWithRoom, contacts, studyIds});
    if (!browsing.designs.length) return {...project, text:t("There are no published photos for this type yet.", "ยังไม่มีรูปงานประเภทนี้") + "\n\n" + project.text};
    const intro = t("Open a photo to see the design.", "กดรูปเพื่อดูรายละเอียด");
    return {...project, text:intro + "\n\n" + project.text, designs:browsing.designs};
  }
  if (galleryWords.test(query) && !exact && !type && !table) {
    const study = isBuiltIn ? "builtin" : room?.toLowerCase();
    if (studyIds?.length === 0) return reply(t("Contact the showroom to ask about designs.", "ติดต่อโชว์รูมเพื่อสอบถามแบบที่สนใจ"), [contactLink], nextContext);
    return reply(t("Choose a photo, then select “Ask about this design”.",
      "เลือกรูปที่ชอบ แล้วกด “สอบถามแบบนี้”"),
    [{label: isBuiltIn && (!studyIds || studyIds.includes("builtin")) ? t("See built-in designs", "ดูแบบบิวท์อิน") : t("See room photos", "ดูตัวอย่างห้อง"),
      href: isBuiltIn ? builtInGalleryHref(lang, studyIds) : href(lang, "projects", study && (!studyIds || studyIds.includes(study)) ? {study} : {})}], nextContext);
  }
  if (planning || (!type && !table && !exact && !furnitureWords.test(query))) {
    const projectReply = answerBuiltIn({lang, text, context, contacts, studyIds});
    if (projectReply) return projectReply;
  }

  const search = searchCatalog(catalogQuery);
  if (search) return search;
  const asksSize = sizeWords.test(query);
  const asksMaterial = materialWords.test(query);
  const asksFinish = finishWords.test(query);
  const asksPrice = priceWords.test(query) && !(asksSize && /เท่าไหร่|เท่าไร/.test(query) && !/ราคา|บาท/.test(query));
  if (current && (scoped || asksSize || asksMaterial || asksFinish || asksPrice || (variant && sizeChoice)
    || /\b(?:this (?:one|model)|sku|model code|details|enquire)\b|รุ่นนี้|ตัวนี้|รายละเอียด|สนใจรุ่น|รหัสรุ่น/.test(query))) {
    const options = variant ? [variant] : current.variants || [current];
    const specific = asksSize || asksMaterial || asksPrice || asksFinish;
    const lines = options.map(option => {
      const facts = [];
      if (asksPrice || !specific) facts.push([money(option.price), current.packSize > 1 &&
        t(`set of ${current.packSize} chairs`, `ชุด ${current.packSize} ตัว`)].filter(Boolean).join(" / "));
      if (asksSize || !specific) facts.push(t(option.dimensions, option.dimensionsTh));
      if (!facts.length) return "";
      return [option.label && t(option.label, option.labelTh), ...facts].filter(Boolean).join(" · ");
    }).filter(Boolean);
    const content = [name(current)];
    if (asksPrice || !specific) content.push(t("Catalog price", "ราคาตามแคตตาล็อก"));
    content.push(...lines);
    if (asksMaterial || !specific) content.push(t(current.material, current.materialTh));
    if (asksFinish) content.push(t(current.description, current.th));
    if (/\b(?:sku|model code)\b|รหัสรุ่น/.test(query)) content.push(options.map(option => option.sku).join(" / "));
    const selected = variant || getStartingVariant(current);
    const params = detail(current, selected);
    const links = [handoff(params, t("Ask about this model", "สอบถามรุ่นนี้"))];
    return { ...reply(content.join("\n"), links, productContext),
      cards: [{productId: current.id, ...(selected && {variant: selected.sku})}] };
  }
  if (furnitureWords.test(query) || priceWords.test(query) || sizeWords.test(query) || materialWords.test(query)) return browsePrompt();
  return reply(t("Ask about prices, sizes or built-ins. For other questions, contact the showroom.",
    "ถามเรื่องราคา ขนาดสินค้า หรืองานบิวท์อินได้เลย เรื่องอื่น ๆ สอบถามโชว์รูมได้โดยตรง"),
  [ask(t("Find furniture", "หาเฟอร์นิเจอร์")), planBuiltIns, handoff(previous ? detail(previous, selectedVariant(previous, "", context)) : {topic: projectFollowUp ? "built-in" : "general"})], context);
}
