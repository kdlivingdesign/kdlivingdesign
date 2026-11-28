"use client";

import Link from "@/components/StorefrontLink";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import Icon from "../../components/Icon";
import { listenForEnquiry } from "../chat/handoff";
import { useQuery } from "../../components/QueryState";
import { getStartingVariant, rooms } from "../../lib/products";
import { productImageProps } from "../../lib/productImages";
import { absoluteUrl } from "../../lib/seo";
import { href, tr } from "../../lib/site";
import ShowroomThumbnail from "../showroom/ShowroomThumbnail";
import { getStudyPhoto } from "../showroom/studyPhoto";
import { enquiryEmail, lineContactDetails } from "./channels";
import { saveLocaleDraft, takeLocaleDraft } from "./localeDraft";
import ChoiceDialog from "./ChoiceDialog";
import ProductSelection from "./ProductSelection";
import styles from "./contact.module.css";

const topics = [
  { id: "furniture", label: ["Furniture", "เฟอร์นิเจอร์"], message: ["I'd like to ask about furniture.", "ขอสอบถามเรื่องเฟอร์นิเจอร์"] },
  { id: "built-in", label: ["Built-ins", "งานบิวท์อิน"], message: ["I'd like help planning built-ins for my home.", "ขอปรึกษางานบิวท์อิน"] },
  { id: "delivery", label: ["Delivery", "การจัดส่ง"], message: ["Please confirm delivery availability and the fee for my address.", "ขอสอบถามพื้นที่ให้บริการจัดส่งและค่าจัดส่งไปยังที่อยู่ของฉัน"] },
  { id: "visit", label: ["Showroom visit", "นัดชมโชว์รูม"], message: ["I'd like to visit the showroom.", "ขอนัดชมโชว์รูม"] }
];
const generalTopic = { id: "general", label: ["Another question", "เรื่องอื่น ๆ"], message: ["I have a question.", "ขอสอบถามข้อมูล"] };

const districtField = { name: "district", label: ["District and province", "อำเภอและจังหวัด"], example: ["Mueang Chiang Mai, Chiang Mai", "เช่น อำเภอเมืองเชียงใหม่ จังหวัดเชียงใหม่"] };
const projectFields = [
  { name: "room", label: ["Room or project", "ห้องหรืองานที่ต้องการทำ"], example: ["Kitchen cabinets", "เช่น ตู้ครัว"] },
  districtField,
  { name: "dimensions", label: ["Approximate measurements", "ขนาดพื้นที่โดยประมาณ"], example: ["3 × 4 m", "เช่น 3 × 4 ม."], optional: true },
  { name: "budget", label: ["Budget", "งบประมาณ"], example: ["฿50,000–80,000", "เช่น 50,000–80,000 บาท"], optional: true }
];

const deliveryFields = [
  { name: "model", label: ["Model not listed above", "รุ่นอื่นที่ไม่อยู่ในรายการ"], example: ["Product name or code", "ชื่อสินค้าหรือรหัสรุ่น"], optional: true },
  districtField,
  { name: "postcode", label: ["Postcode", "รหัสไปรษณีย์"], example: ["e.g. 50000", "เช่น 50000"] },
];

const roomSuggestions = [["Kitchen", "ห้องครัว"], ["Living room", "ห้องนั่งเล่น"], ["Bedroom", "ห้องนอน"], ["Dining room", "ห้องรับประทานอาหาร"]];

function localizedRoom(value, lang) {
  const suggestion = roomSuggestions.find(room => room.includes(value));
  return suggestion ? tr(lang, ...suggestion) : value;
}

function resolveReference(products, studies, { id, variant, study, photo }) {
  const product = products.find(item => item.id === id);
  if (product) {
    const option = product.variants?.find(item => item.sku === variant) || getStartingVariant(product);
    return { id: product.id, variant: option?.sku };
  }
  const selection = getStudyPhoto(study, Number(photo), studies);
  return selection ? { study: selection.studyId, photo: selection.photoNumber } : {};
}

function initialCatalog(products, reference) {
  const product = products.find(item => item.id === reference.id);
  return { category: product?.category || "", modelId: product?.id || "", variantSku: reference.variant || "", quantity: "" };
}

function copyWithSelection(message) {
  const previousFocus = document.activeElement;
  const input = document.createElement("textarea");
  input.value = message;
  input.readOnly = true;
  input.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none";
  input.addEventListener("copy", event => {
    if (!event.clipboardData) return;
    event.clipboardData.setData("text/plain", message);
    event.preventDefault();
  }, { once: true });
  document.body.append(input);
  try {
    input.select();
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    input.remove();
    previousFocus?.focus?.({ preventScroll: true });
  }
}

async function copySelectedText(node, lang, success) {
  try {
    await navigator.clipboard.writeText(node.textContent);
    return success;
  } catch {
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(node);
    selection.removeAllRanges();
    selection.addRange(range);
    try {
      if (document.execCommand("copy")) return success;
    } catch { /* A restricted clipboard still allows the visitor to copy the selection. */ }
    return tr(lang, "Text selected. Choose Copy.", "เลือกข้อความแล้ว กดคัดลอกได้เลย");
  }
}

export function LineContact({ lang, item, anchor }) {
  const [status, setStatus] = useState("");
  const idRef = useRef(null);
  const t = (en, th) => tr(lang, en, th);
  const { id: lineId, direct: directChat, link: friendUrl } = lineContactDetails(item);
  async function copyId() {
    setStatus(await copySelectedText(idRef.current, lang, t("LINE ID copied.", "คัดลอก LINE ID แล้ว")));
  }
  return <div id={anchor ? "showroom-line" : undefined} className={styles.method} tabIndex={-1}>
    <h2 className={styles.methodTitle}><Icon name="line" size={24} /><strong>{item.label}</strong></h2>
    {(friendUrl || (item.url && !item.url.endsWith("#showroom-line"))) && <a className="line-contact-link" href={friendUrl || item.url}>
      {directChat ? t("Chat with the showroom", "แชตกับโชว์รูม") : t("Add us on LINE", "เพิ่มเพื่อนใน LINE")}
    </a>}
    {lineId && <button className="method-action" id={anchor ? "copy-line" : undefined} type="button" onClick={copyId}>
      <strong id={anchor ? "line-id" : undefined} ref={idRef}>{lineId}</strong><span><Icon name="copy" size={15} />{t("Copy LINE ID", "คัดลอก LINE ID")}</span>
    </button>}
    {status && <span role="status">{status}</span>}
  </div>;
}

export function Consultation({ lang, contacts, products, studies }) {
  const query = useQuery();
  const t = (en, th) => tr(lang, en, th);
  const reference = resolveReference(products, studies, {
    id: query.get("id"), variant: query.get("variant"), study: query.get("study"), photo: query.get("photo"),
  });
  const availableTopics = query.get("topic") === "general" ? [...topics, generalTopic] : topics;
  const requestedTopic = availableTopics.find(entry => entry.id === query.get("topic"))?.id;
  const initialTopic = requestedTopic === "delivery" ? "delivery" : reference.study ? (reference.study === "builtin" ? "built-in" : "furniture") : requestedTopic || "furniture";

  return <section id="consultation" className="consultation" aria-label={t("Showroom enquiry", "สอบถามโชว์รูม")}>
    <EnquiryDesk key={lang} lang={lang} products={products} studies={studies} requestedReference={reference} contacts={contacts}
      initialTopic={initialTopic} availableTopics={availableTopics} search={query.toString()} />
  </section>;
}

function EnquiryDesk({ lang, products, studies, requestedReference, initialTopic, availableTopics, search, contacts }) {
  const t = (en, th) => tr(lang, en, th);
  const [reference, setReference] = useState(requestedReference);
  const [selectedTopic, setSelectedTopic] = useState(initialTopic);
  const [details, setDetails] = useState("");
  const [projectValues, setProjectValues] = useState({});
  const [catalog, setCatalog] = useState(() => initialCatalog(products, requestedReference));
  const [incoming, setIncoming] = useState(null);
  const [copyStatus, setCopyStatus] = useState("");
  const touched = useRef(false);
  const queryProduct = products.find(item => item.id === reference.id);
  const queryVariant = queryProduct?.variants?.find(item => item.sku === reference.variant);
  const selection = getStudyPhoto(reference.study, reference.photo, studies);
  const projectLink = selection && href(lang, "projects", { study: selection.studyId, photo: selection.photoNumber }) + "#selected-design";
  const showCatalog = queryProduct || selectedTopic === "furniture" || selectedTopic === "delivery";
  const product = showCatalog ? products.find(item => item.id === catalog.modelId && item.category === catalog.category) : undefined;
  const variant = product?.variants?.find(item => item.sku === catalog.variantSku);
  const sku = variant?.sku || (!product?.variants?.length ? product?.sku : undefined);
  const quantity = product && Number.isSafeInteger(Number(catalog.quantity)) && Number(catalog.quantity) > 0
    ? Number(catalog.quantity) : null;
  const fields = selectedTopic === "built-in" ? projectFields
    : selectedTopic === "delivery" ? deliveryFields.filter(field => !product || field.name !== "model") : [];
  const visibleTopics = selectedTopic === "general" && !availableTopics.includes(generalTopic)
    ? [...availableTopics, generalTopic] : availableTopics;
  const email = enquiryEmail(contacts);
  const recipient = email && email.url.split(/[?#]/, 1)[0];
  const channelLinks = ["line", "facebook"].flatMap(type => {
    const item = contacts.find(contact => contact.type === type && contact.enabled !== false && contact.url);
    if (!item) return [];
    const href = type === "line" && /^\/(?:en\/)?contact\/?(?:\?[^#]*)?#showroom-line$/.test(item.url)
      ? "#showroom-line" : item.url;
    return [{ ...item, href }];
  });
  const topic = visibleTopics.find(entry => entry.id === selectedTopic) || generalTopic;

  useEffect(() => {
    if (touched.current) return;
    setSelectedTopic(initialTopic);
    setReference(requestedReference);
    setCatalog(initialCatalog(products, requestedReference));
  }, [initialTopic, products, requestedReference]);
  const saveBeforeLanguageSwitch = useEffectEvent(event => {
    if (!touched.current || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.("a[hreflang]");
    if (!link || link.hreflang === lang) return;
    const url = new URL(link.href);
    if (url.origin !== location.origin || !/^\/(?:en\/)?contact\/?$/.test(url.pathname)) return;
    saveLocaleDraft(url.pathname + url.search, { selectedTopic, projectValues, details, catalog, reference });
  });
  const restoreLanguageDraft = useEffectEvent(() => {
    if (search !== new URLSearchParams(location.search).toString()) return;
    const saved = takeLocaleDraft(location.pathname + location.search);
    if (!saved || (saved.selectedTopic !== generalTopic.id && !topics.some(item => item.id === saved.selectedTopic))) return;
    const text = typeof saved.details === "string" ? saved.details.slice(0, 750) : "";
    const values = {};
    for (const field of [...projectFields, ...deliveryFields]) {
      if (typeof saved.projectValues?.[field.name] === "string") values[field.name] = saved.projectValues[field.name].slice(0, 80);
    }
    if (values.room) values.room = localizedRoom(values.room, lang);
    const restoredReference = saved.reference ? resolveReference(products, studies, saved.reference) : requestedReference;
    touched.current = true;
    setReference(restoredReference);
    setSelectedTopic(saved.selectedTopic);
    setProjectValues(values);
    setDetails(text);
    const restoredProduct = products.find(item => item.id === (restoredReference.id || saved.catalog?.modelId));
    const savedCategory = saved.catalog?.category;
    const restoredCategory = restoredProduct?.category ||
      (products.some(item => item.category === savedCategory) ? savedCategory : "");
    const restoredVariant = restoredReference.id ? restoredReference.variant
      : restoredProduct?.variants?.find(item => item.sku === saved.catalog?.variantSku)?.sku;
    const restoredQuantity = Number(saved.catalog?.quantity);
    setCatalog({ category: restoredCategory, modelId: restoredProduct?.id || "", variantSku: restoredVariant || "",
      quantity: restoredProduct && Number.isSafeInteger(restoredQuantity) && restoredQuantity > 0 ? String(restoredQuantity) : "" });
  });
  useEffect(() => {
    restoreLanguageDraft();
    document.addEventListener("click", saveBeforeLanguageSwitch, true);
    return () => document.removeEventListener("click", saveBeforeLanguageSwitch, true);
  }, [lang, search]);

  function applyHandoff({ brief, question, nextReference, nextTopic, changesReference }) {
    touched.current = true;
    setIncoming(null);
    setCopyStatus("");
    if (brief || changesReference) {
      setReference(nextReference);
      setCatalog(initialCatalog(products, nextReference));
      setSelectedTopic(brief ? "built-in" : nextTopic);
    }
    if (brief) {
      setProjectValues({ ...brief, room: localizedRoom(brief.room, lang) });
      setDetails(brief.details || "");
    } else {
      setDetails(previous => previous.trim() === question ? previous : [previous, question].filter(Boolean).join("\n\n"));
    }
  }
  const receive = useEffectEvent(entry => {
    const changesReference = Boolean(requestedReference.id || requestedReference.study) &&
      (requestedReference.id !== reference.id || requestedReference.variant !== reference.variant ||
        requestedReference.study !== reference.study || requestedReference.photo !== reference.photo);
    const handoff = { ...entry, nextReference: requestedReference, nextTopic: initialTopic, changesReference };
    if (touched.current && (entry.brief || changesReference)) setIncoming(handoff);
    else applyHandoff(handoff);
  });
  useEffect(() => listenForEnquiry(search, receive), [search]);

  function composeMessage() {
    const lines = [t("Hello KD Living Design,", "สวัสดี KD Living Design"), t(...topic.message)];
    if (product) {
      const productLabel = lang === "th" ? product.typeTh + " " + product.name : product.name;
      const variantLabel = variant && t(variant.label, variant.labelTh);
      lines.push([t("Product", "สินค้า"), productLabel, variantLabel, sku].filter(Boolean).join(" · "));
      if (quantity) lines.push(t("Quantity", "จำนวน") + ": " + quantity);
    } else if (showCatalog && catalog.category) {
      const categoryLabel = rooms[catalog.category]?.[lang];
      if (categoryLabel) lines.push(t("Product category", "หมวดหมู่สินค้า") + ": " + categoryLabel);
    }
    if (selection) {
      lines.push([t("Showroom photo", "รูปโชว์รูม") + " · " + t(...selection.study.label) + " · " + t(...selection.photo.title), absoluteUrl(projectLink)].join("\n"));
    }
    const formDetails = fields.flatMap(field => {
      const value = projectValues[field.name]?.trim();
      return value ? [t(...field.label) + ": " + value] : [];
    });
    if (formDetails.length) lines.push(formDetails.join("\n"));
    if (details.trim()) lines.push(details.trim());
    return lines.join("\n\n").replace(/\r\n|\r|\n/g, "\r\n");
  }
  async function copyMessage(message, openingChannel) {
    setCopyStatus("");
    const copied = t("Message copied.", "คัดลอกข้อความแล้ว");
    // A channel can move focus as soon as it opens, so copy synchronously when available.
    if (openingChannel && copyWithSelection(message)) {
      setCopyStatus(copied);
      return;
    }
    try {
      await navigator.clipboard.writeText(message);
      setCopyStatus(copied);
    } catch {
      setCopyStatus(!openingChannel && copyWithSelection(message) ? copied
        : t("Could not copy the enquiry. You can select and copy your text from the form.", "คัดลอกข้อความไม่ได้ คุณสามารถเลือกและคัดลอกข้อความในแบบฟอร์มได้"));
    }
  }
  function submit(event) {
    event.preventDefault();
    const body = composeMessage();
    void copyMessage(body, Boolean(recipient));
    if (recipient) {
      const subject = [t(...topic.label), sku || product?.name, quantity && `${t("Qty", "จำนวน")} ${quantity}`, "KD Living Design"].filter(Boolean).join(" · ");
      const query = new URLSearchParams({ subject, body }).toString().replaceAll("+", "%20");
      window.location.href = `${recipient}?${query}`;
    }
  }
  function openChannel(event) {
    if (event.type === "auxclick" && event.button !== 1) return;
    if (!event.currentTarget.closest("form").reportValidity()) {
      event.preventDefault();
      return;
    }
    void copyMessage(composeMessage(), true);
  }
  function markEdited() {
    touched.current = true;
    setCopyStatus("");
  }
  return <div className="consultation-desk">
    {queryProduct && <Link className="product-ref" href={href(lang, "product", { id: queryProduct.id, ...(queryVariant ? { variant: queryVariant.sku } : {}) })}>
      <img {...productImageProps(queryProduct, 0, "5rem")} alt="" />
      <span><small>{t("Selected product", "สินค้าที่เลือก")}</small>
        <strong>{lang === "th" && queryProduct.typeTh + " "}<span lang="en">{queryProduct.name}</span></strong>
        <span>{queryVariant && t(queryVariant.label, queryVariant.labelTh) + " · "}{t("Model", "รหัสรุ่น")} {queryVariant?.sku || queryProduct.sku}</span></span>
    </Link>}
    {selection && <Link className="product-ref design-ref" href={projectLink}>
      <ShowroomThumbnail photo={selection.photo} compact />
      <span><small>{t("Showroom photo", "รูปโชว์รูมที่เลือก")}</small>
        <strong>{t(...selection.photo.title)}</strong>
        <span>{t(...selection.study.label)}</span></span>
    </Link>}
    {incoming && <div className="handoff-conflict">
      <p role="status">{incoming.brief
        ? t("Replace your form details with the chat details?", "ต้องการใช้รายละเอียดจากแชตแทนข้อมูลในแบบฟอร์มไหม?")
        : t("Use the product or photo from the chat in this enquiry?", "ต้องการใช้สินค้าหรือรูปจากแชตในการสอบถามครั้งนี้ไหม?")}</p>
      <div className="handoff-actions">
        <button type="button" className="button outline" onClick={() => applyHandoff(incoming)}>{t("Use chat details", "ใช้รายละเอียดจากแชต")}</button>
        <button type="button" className="handoff-dismiss" onClick={() => setIncoming(null)}>{t("Keep my details", "เก็บข้อมูลเดิม")}</button>
      </div>
    </div>}
    <form id="enquiry-form" onSubmit={submit} onChange={markEdited}>
      <fieldset>
        <legend>{t("Topic", "หัวข้อ")}</legend>
        <div className="enquiry-topics">{visibleTopics.map(topic =>
          <label key={topic.id} className="enquiry-topic">
            <input type="radio" name="topic" value={topic.id} checked={selectedTopic === topic.id} onChange={() => setSelectedTopic(topic.id)} />
            <span>{t(...topic.label)}</span>
          </label>)}</div>
      </fieldset>
      {showCatalog && <ProductSelection lang={lang} products={products} {...catalog} onChange={next => {
        markEdited();
        setCatalog(next);
      }} showProductFields={!queryProduct} />}
      {fields.length > 0 && <fieldset className="project-fields">
        <legend>{selectedTopic === "delivery" ? t("Delivery details", "ข้อมูลจัดส่ง") : t("Built-in details", "รายละเอียดงานบิวท์อิน")}</legend>
        <div className="project-fields-grid">
          {fields.map(field => field.name === "room" ? <ChoiceDialog key={field.name}
            name="enquiry-room" lang={lang} label={t(...field.label)}
            placeholder={t("Choose a room or project", "เลือกห้องหรืองานที่ต้องการทำ")}
            value={projectValues.room || ""} options={roomSuggestions.map(room => ({ value: t(...room), label: t(...room) }))}
            custom={{ label: t("Other room or project", "ห้องหรืองานอื่น ๆ"), placeholder: t(...field.example), maxLength: 80 }}
            onChange={value => {
              markEdited();
              setProjectValues(previous => ({ ...previous, room: value }));
            }} /> : <label key={field.name}>
            <span>{t(...field.label)}{field.optional && <small> {t("(optional)", "(ถ้ามี)")}</small>}</span>
            <input type="text" name={field.name}
              inputMode={field.name === "postcode" ? "numeric" : undefined} maxLength={field.name === "postcode" ? 5 : 80} placeholder={t(...field.example)}
              value={projectValues[field.name] || ""} onChange={event => {
                const value = event.target.value;
                setProjectValues(previous => ({...previous, [field.name]:value}));
              }} />
          </label>)}
        </div>
        {selectedTopic === "built-in" && <p>{t("We take on built-in projects in northern Thailand and Isan.", "รับงานบิวท์อินในภาคเหนือและภาคอีสาน")}</p>}
      </fieldset>}
      <label className="enquiry-field" htmlFor="enquiry-details">{t("Your message", "ข้อความของคุณ")}</label>
      <textarea id="enquiry-details" name="details" maxLength={750} rows={4}
        value={details} onChange={event => setDetails(event.target.value)}
        placeholder={selectedTopic === "furniture"
          ? t("Include the model, quantity and delivery district or postcode.", "ระบุรุ่น จำนวน และอำเภอหรือรหัสไปรษณีย์ปลายทาง")
          : selectedTopic === "built-in" ? t("What would you like to change?", "อยากปรับอะไรในห้องบ้าง?") : t("What would you like to ask?", "อยากสอบถามเรื่องอะไร?")} />
      <div className="enquiry-actions">
        <button className="button enquiry-submit" type="submit"><Icon name={recipient ? "email" : "copy"} size={17} />
          {recipient ? t("Open email draft", "เปิดอีเมลฉบับร่าง") : t("Copy message", "คัดลอกข้อความ")}
        </button>
        {channelLinks.map(item => <a key={item.id} className="button outline" href={item.href}
          target={item.href.startsWith("https://") ? "_blank" : undefined} rel={item.href.startsWith("https://") ? "noopener noreferrer" : undefined}
          onClick={openChannel} onAuxClick={openChannel}>
          <Icon name={item.icon} size={17} />{item.label}
        </a>)}
      </div>
      <p className="enquiry-status" role="status">{copyStatus}</p>
    </form>
  </div>;
}
