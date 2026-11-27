"use client";

import Link from "@/components/StorefrontLink";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import Icon from "../../components/Icon";
import { listenForEnquiry } from "../chat/handoff";
import { useQuery } from "../../components/QueryState";
import { getStartingVariant } from "../../lib/products";
import { productImageProps } from "../../lib/productImages";
import { absoluteUrl } from "../../lib/seo";
import { href, tr } from "../../lib/site";
import ShowroomThumbnail from "../showroom/ShowroomThumbnail";
import { getStudyPhoto } from "../showroom/studyPhoto";
import { enquiryEmail, lineContactDetails } from "./channels";
import { saveLocaleDraft, takeLocaleDraft } from "./localeDraft";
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
  { name: "model", label: ["Product or model", "สินค้าหรือรุ่น"], example: ["Product name or code", "ชื่อสินค้าหรือรหัสรุ่น"] },
  districtField,
  { name: "postcode", label: ["Postcode", "รหัสไปรษณีย์"], example: ["e.g. 50000", "เช่น 50000"] },
];

async function copySelectedText(node, lang, success) {
  try {
    await navigator.clipboard.writeText(node.value ?? node.textContent);
    return success;
  } catch {
    if (node instanceof HTMLTextAreaElement) {
      node.focus();
      node.select();
    } else {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(node);
      selection.removeAllRanges();
      selection.addRange(range);
    }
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
  return <div id={anchor ? "showroom-line" : undefined} className="method" tabIndex={-1}>
    <h2><Icon name="line" size={24} /><span>{item.label}</span></h2>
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
  const product = products.find(entry => entry.id === query.get("id"));
  const variant = product && (product.variants?.find(entry => entry.sku === query.get("variant")) || getStartingVariant(product));
  const sku = variant?.sku || product?.sku;
  const variantLabel = variant && t(variant.label, variant.labelTh);
  const selection = !product && getStudyPhoto(query.get("study"), Number(query.get("photo")), studies);
  const email = enquiryEmail(contacts);
  const projectLink = selection && href(lang, "projects", { study: selection.studyId, photo: selection.photoNumber }) + "#selected-design";
  const availableTopics = query.get("topic") === "general" ? [...topics, generalTopic] : topics;
  const requestedTopic = availableTopics.find(entry => entry.id === query.get("topic"))?.id;
  const initialTopic = requestedTopic === "delivery" ? "delivery" : selection ? (selection.studyId === "builtin" ? "built-in" : "furniture") : requestedTopic || "furniture";
  const otherChannels = contacts.filter(item => item.type === "facebook" || item.type === "line");

  return <section id="consultation" className="consultation" aria-labelledby="consultation-title">
    <div className="consultation-intro">
      <h2 id="consultation-title">{t("Prepare your enquiry", "เตรียมข้อความสอบถาม")}</h2>
      <p className="lead">{email ? t("Review your message, then send it by email or copy it for another channel.", "ตรวจข้อความก่อนส่งทางอีเมล หรือคัดลอกไปส่งทางช่องทางอื่น") : t("Review and copy your message before contacting the showroom.", "ตรวจและคัดลอกข้อความก่อนติดต่อโชว์รูม")}</p>
      {product && <Link className="product-ref" href={href(lang, "product", { id: product.id, ...(variant ? { variant: sku } : {}) })}>
        <img {...productImageProps(product, 0, "5rem")} alt="" />
        <span><small>{t("Selected product", "สินค้าที่เลือก")}</small>
          <strong>{lang === "th" && product.typeTh + " "}<span lang="en">{product.name}</span></strong>
          <span>{variantLabel && variantLabel + " · "}{t("Model", "รหัสรุ่น")} {sku}</span></span>
      </Link>}
      {selection && <Link className="product-ref design-ref" href={projectLink}>
        <ShowroomThumbnail photo={selection.photo} compact />
        <span><small>{t("Showroom photo", "รูปโชว์รูมที่เลือก")}</small>
          <strong>{t(...selection.photo.title)}</strong>
          <span>{t(...selection.study.label)}</span></span>
      </Link>}
    </div>
    <EnquiryDesk key={JSON.stringify([lang, product?.id, sku, projectLink, initialTopic])}
      lang={lang} product={product} sku={sku} variantLabel={variantLabel} selection={selection} projectLink={projectLink} email={email}
      otherChannels={otherChannels} hasOtherMethods={contacts.some(item => item.type !== "enquiry" && item.type !== "map")}
      initialTopic={initialTopic} availableTopics={availableTopics} search={query.toString()} />
  </section>;
}

function EnquiryDesk({ lang, product, sku, variantLabel, selection, projectLink, initialTopic, availableTopics, search, email, hasOtherMethods, otherChannels }) {
  const t = (en, th) => tr(lang, en, th);
  const [selectedTopic, setSelectedTopic] = useState(initialTopic);
  const [details, setDetails] = useState("");
  const [projectValues, setProjectValues] = useState({});
  const [draft, setDraft] = useState(null);
  const [incoming, setIncoming] = useState(null);
  const [copyStatus, setCopyStatus] = useState("");
  const detailsRef = useRef(null);
  const draftRef = useRef(null);
  const titleRef = useRef(null);
  const edited = useRef(false);
  const touched = useRef(false);
  const lastPreview = useRef(null);
  const fieldsFor = topicId => topicId === "built-in" ? projectFields : topicId === "delivery" ? deliveryFields.filter(field => !product || field.name !== "model") : [];
  const fields = fieldsFor(selectedTopic);
  const reviewing = draft !== null;
  const visibleTopics = selectedTopic === "general" && !availableTopics.includes(generalTopic)
    ? [...availableTopics, generalTopic] : availableTopics;
  const recipient = email && email.url.split(/[?#]/, 1)[0];
  const topic = visibleTopics.find(entry => entry.id === selectedTopic) || generalTopic;
  const subject = [t(...topic.label), sku, "KD Living Design"].filter(Boolean).join(" · ");
  const emailQuery = reviewing && new URLSearchParams({subject, body: draft.replace(/\r\n|\r|\n/g, "\r\n")}).toString().replaceAll("+", "%20");
  const emailLink = recipient && draft?.trim() ? `${recipient}?${emailQuery}` : undefined;

  useEffect(() => {
    if (!touched.current) setSelectedTopic(initialTopic);
  }, [initialTopic]);
  const saveBeforeLanguageSwitch = useEffectEvent(event => {
    if (!touched.current || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.("a[hreflang]");
    if (!link || link.hreflang === lang) return;
    const url = new URL(link.href);
    if (url.origin !== location.origin || !/^\/(?:en\/)?contact\/?$/.test(url.pathname)) return;
    const source = composeMessage(selectedTopic, projectValues, details);
    const previous = lastPreview.current;
    const editedPreview = reviewing ? draft : previous?.source === source ? previous.text : null;
    saveLocaleDraft(url.pathname + url.search, { selectedTopic, projectValues, details, reviewing,
      editedPreview: editedPreview !== source ? editedPreview : null });
  });
  const restoreLanguageDraft = useEffectEvent(() => {
    if (search !== new URLSearchParams(location.search).toString()) return;
    const saved = takeLocaleDraft(location.pathname + location.search);
    if (!saved || !visibleTopics.some(item => item.id === saved.selectedTopic)) return;
    const text = typeof saved.details === "string" ? saved.details.slice(0, 750) : "";
    const values = {};
    for (const field of [...projectFields, ...deliveryFields]) {
      if (typeof saved.projectValues?.[field.name] === "string") values[field.name] = saved.projectValues[field.name].slice(0, 80);
    }
    const source = composeMessage(saved.selectedTopic, values, text);
    const preview = typeof saved.editedPreview === "string" ? saved.editedPreview.slice(0, 2500) : source;
    touched.current = true;
    setSelectedTopic(saved.selectedTopic);
    setProjectValues(values);
    setDetails(text);
    lastPreview.current = { source, text: preview };
    if (saved.reviewing) setDraft(preview);
  });
  useEffect(() => {
    restoreLanguageDraft();
    document.addEventListener("click", saveBeforeLanguageSwitch, true);
    return () => document.removeEventListener("click", saveBeforeLanguageSwitch, true);
  }, [lang, search]);

  function applyHandoff({brief, question}) {
    touched.current = true;
    setIncoming(null);
    setCopyStatus("");
    if (brief) {
      setSelectedTopic("built-in");
      setProjectValues(brief);
      setDetails(brief.details || "");
      const message = composeMessage("built-in", brief, brief.details);
      lastPreview.current = {source:message, text:message};
      setDraft(message);
    } else if (reviewing) {
      setDraft(previous => previous.trim() === question ? previous : [previous, question].filter(Boolean).join("\n\n"));
    } else {
      setDetails(previous => previous.trim() === question ? previous : [previous, question].filter(Boolean).join("\n\n"));
    }
  }
  const receive = useEffectEvent(entry => {
    if (entry.brief && touched.current) setIncoming(entry);
    else applyHandoff(entry);
  });
  useEffect(() => listenForEnquiry(search, receive), [search]);

  useEffect(() => {
    if (reviewing) titleRef.current?.focus();
    else if (edited.current) detailsRef.current?.focus();
  }, [reviewing]);

  function composeMessage(topicId, values, message) {
    const topic = visibleTopics.find(entry => entry.id === topicId) || generalTopic;
    const lines = [t("Hello KD Living Design,", "สวัสดี KD Living Design"), t(...topic.message)];
    if (product) {
      const productLabel = lang === "th" ? product.typeTh + " " + product.name : product.name;
      lines.push([t("Product", "สินค้า"), productLabel, variantLabel, sku].filter(Boolean).join(" · "));
    }
    if (selection) {
      lines.push([t("Showroom photo", "รูปโชว์รูม") + " · " + t(...selection.study.label) + " · " + t(...selection.photo.title), absoluteUrl(projectLink)].join("\n"));
    }
    const formDetails = fieldsFor(topicId).flatMap(field => {
      const value = values[field.name]?.trim();
      return value ? [t(...field.label) + ": " + value] : [];
    });
    if (formDetails.length) lines.push(formDetails.join("\n"));
    if (message?.trim()) lines.push(message.trim());
    return lines.join("\n\n");
  }
  function prepare(event) {
    event.preventDefault();
    const source = composeMessage(selectedTopic, projectValues, details);
    const text = source === lastPreview.current?.source ? lastPreview.current.text : source;
    lastPreview.current = {source, text};
    touched.current = true;
    setCopyStatus("");
    setDraft(text);
  }
  function edit() {
    edited.current = true;
    if (lastPreview.current) lastPreview.current.text = draft;
    setDraft(null);
  }
  async function copyMessage() {
    setCopyStatus(await copySelectedText(draftRef.current, lang, t("Message copied.", "คัดลอกข้อความแล้ว")));
  }
  return <div className="consultation-desk">
    {incoming && <div className="draft-conflict">
      <p role="status">{t("Replace your current draft with the chat details?", "ต้องการใช้รายละเอียดจากแชตแทนข้อความร่างนี้ไหม?")}</p>
      <div className="draft-actions">
        <button type="button" className="button outline" onClick={() => applyHandoff(incoming)}>{t("Use chat details", "ใช้รายละเอียดจากแชต")}</button>
        <button type="button" className="enquiry-edit" onClick={() => setIncoming(null)}>{t("Keep my draft", "เก็บข้อความเดิม")}</button>
      </div>
    </div>}
    <form id="enquiry-form" onSubmit={prepare} onChange={() => { touched.current = true; }} hidden={reviewing}>
      <fieldset>
        <legend>{t("Topic", "หัวข้อ")}</legend>
        <div className="enquiry-topics">{visibleTopics.map(topic =>
          <label key={topic.id} className="enquiry-topic">
            <input type="radio" name="topic" value={topic.id} checked={selectedTopic === topic.id} onChange={() => setSelectedTopic(topic.id)} />
            <span>{t(...topic.label)}</span>
          </label>)}</div>
      </fieldset>
      {fields.length > 0 && <fieldset className="project-fields">
        <legend>{selectedTopic === "delivery" ? t("Delivery details", "ข้อมูลจัดส่ง") : t("Built-in details", "รายละเอียดงานบิวท์อิน")}</legend>
        <div className="project-fields-grid">
          {fields.map(field => <label key={field.name}>
            <span>{t(...field.label)}{field.optional && <small> {t("(optional)", "(ถ้ามี)")}</small>}</span>
            <input type="text" name={field.name} inputMode={field.name === "postcode" ? "numeric" : undefined} maxLength={field.name === "postcode" ? 5 : 80} placeholder={t(...field.example)}
              value={projectValues[field.name] || ""} onChange={event => {
                const value = event.target.value;
                setProjectValues(previous => ({...previous, [field.name]:value}));
              }} />
          </label>)}
        </div>
        {selectedTopic === "built-in" && <p>{t("We take on built-in projects in northern Thailand and Isan.", "รับงานบิวท์อินในภาคเหนือและภาคอีสาน")}</p>}
      </fieldset>}
      <label className="enquiry-field" htmlFor="enquiry-details">{t("Your message", "ข้อความของคุณ")}</label>
      <textarea ref={detailsRef} id="enquiry-details" name="details" maxLength={750} rows={4}
        value={details} onChange={event => setDetails(event.target.value)}
        placeholder={selectedTopic === "furniture"
          ? t("Include the model, quantity and delivery district or postcode.", "ระบุรุ่น จำนวน และอำเภอหรือรหัสไปรษณีย์ปลายทาง")
          : selectedTopic === "built-in" ? t("What would you like to change?", "อยากปรับอะไรในห้องบ้าง?") : t("What would you like to ask?", "อยากสอบถามเรื่องอะไร?")} />
      <button className="button enquiry-submit" type="submit"><Icon name={email ? "email" : "message"} size={17} />{t("Preview message", "ดูข้อความก่อนส่ง")}</button>
    </form>
    {reviewing && <div id="enquiry-draft">
      <h3 ref={titleRef} id="draft-title" tabIndex={-1}>{email ? t("Your email draft", "อีเมลฉบับร่าง") : t("Your enquiry", "ข้อความสอบถาม")}</h3>
      {email ? <dl className="draft-headers">
        <dt>{t("To", "ถึง")}</dt><dd>{decodeURIComponent(recipient.slice(7))}</dd>
        <dt>{t("Subject", "เรื่อง")}</dt><dd>{subject}</dd>
      </dl> : <p>{t("Email is unavailable. Copy your message to keep it.", "ขณะนี้ยังติดต่อทางอีเมลไม่ได้ คุณคัดลอกข้อความเก็บไว้ได้")}</p>}
      <textarea ref={draftRef} aria-labelledby="draft-title" id="draft-text" rows={5} maxLength={2500}
        value={draft} onChange={event => { touched.current = true; setDraft(event.target.value); setCopyStatus(""); }} />
      <div className="draft-actions">
        {email ? <a className="button" id="compose-email" aria-disabled={!emailLink} href={emailLink}>
          <Icon name="email" size={17} />{t("Open email app", "เปิดแอปอีเมล")}
        </a> : hasOtherMethods && <a className="button" href="#contact-methods">
          <Icon name="message" size={17} />{t("Contact options", "ดูช่องทางติดต่อ")}
        </a>}
        <button className="button outline" id="copy-message" type="button" onClick={copyMessage} disabled={!draft.trim()}><Icon name="copy" size={16} />{t("Copy message", "คัดลอกข้อความ")}</button>
        <button className="enquiry-edit" id="edit-message" type="button" onClick={edit}>{t("Edit details", "แก้ไขรายละเอียด")}</button>
      </div>
      {otherChannels.length > 0 && <div className={styles.draftChannels}>
        <p>{t("Copy your message before opening another contact channel.", "คัดลอกข้อความก่อนเปิดช่องทางติดต่ออื่น")}</p>
        {otherChannels.map(item => <a className="text-link" key={item.id} href={item.type === "line" && item.url.endsWith("#showroom-line") ? "#showroom-line" : item.url} target={item.url.startsWith("/") ? undefined : "_blank"} rel={item.url.startsWith("/") ? undefined : "noopener noreferrer"}>
          <Icon name={item.icon} size={17} />{item.type === "line" && item.url.endsWith("#showroom-line") ? t("View LINE ID", "ดู LINE ID") : item.label}
        </a>)}
      </div>}
      <p className="draft-status" id="message-status" role="status">{copyStatus}</p>
    </div>}
  </div>;
}
