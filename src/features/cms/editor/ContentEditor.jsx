"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { prepareImage, uploadImage } from "../admin/media";
import { validateContent } from "../../../../cms/server/content-validation.mjs";
import { blankProduct, ProductFields, ProjectFields } from "./CatalogFields";
import {
  Bilingual,
  Field,
  ImageField,
  OrderButtons,
  Toggle,
  localized,
  models,
  moved,
  thumbnailFor,
  titleFor,
  translated,
} from "./fields";
import styles from "./editor.module.css";

const services = [
  "enquiry",
  "phone",
  "email",
  "map",
  "line",
  "whatsapp",
  "facebook",
  "website",
  "other",
];
const maxAttempts = 3;
const corePages = new Set(["home", "about", "products", "projects", "delivery", "contact"]);
function newRow(section, id) {
  const data =
    section === "products"
      ? blankProduct(id)
      : section === "projects"
        ? { title: ["", ""], label: ["", ""], icon: "sofa", images: [] }
        : section === "slides"
          ? { alt: localized(), image: "", interval: 3, enabled: true }
          : { label: localized(), detail: localized(), url: "", type: "website", enabled: true };
  return { id, data };
}
const withoutVersion = (rows) => rows.map(({ id, data }) => ({ id, data }));
const signature = (rows) => JSON.stringify(withoutVersion(rows ?? []));
function containsDraft(rows, key) {
  return Boolean(key) && JSON.stringify(rows).includes(JSON.stringify(key));
}
async function request(url, init) {
  const response = await fetch(url, { cache: "no-store", credentials: "same-origin", ...init });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(result.error || "Could not save or load this content.");
    err.status = response.status;
    throw err;
  }
  return result;
}
function MetadataFields({ data, change, t }) {
  return (
    <>
      <Bilingual
        label={t("Page heading", "หัวข้อหน้า")}
        value={data.title}
        change={(title) => change({ title })}
        t={t}
        required
      />
      <Bilingual
        label={t("Introductory text", "ข้อความแนะนำ")}
        value={data.intro}
        change={(intro) => change({ intro })}
        area
        t={t}
      />
      <section className={styles.group}>
        <h3>{t("Search appearance", "ผลการค้นหา")}</h3>
        <Bilingual
          label={t("Search title", "ชื่อหน้าในผลการค้นหา")}
          value={data.seoTitle}
          change={(seoTitle) => change({ seoTitle })}
          t={t}
          required
        />
        <Bilingual
          label={t("Search description", "คำอธิบายในผลการค้นหา")}
          value={data.seoDescription}
          change={(seoDescription) => change({ seoDescription })}
          t={t}
          area
          required
        />
      </section>
    </>
  );
}
function ChannelFields({ data, change, t }) {
  return (
    <>
      <Toggle t={t} checked={data.enabled} change={(enabled) => change({ enabled })} />
      <Field
        label={t("Service", "บริการ")}
        value={data.type}
        change={(type) => change({ type })}
        options={[...new Set([...services, data.type])].map((v) => [
          v,
          {
            enquiry: t("Enquiry", "สอบถามสินค้า"),
            phone: t("Phone", "โทรศัพท์"),
            email: t("Email", "อีเมล"),
            map: t("Map", "แผนที่"),
            line: "LINE",
            whatsapp: "WhatsApp",
            facebook: "Facebook",
            website: t("Website", "เว็บไซต์"),
            other: t("Other service", "บริการอื่น"),
          }[v] || v,
        ])}
      />
      <Bilingual
        label={t("Channel name", "ชื่อช่องทาง")}
        value={data.label}
        change={(label) => change({ label })}
        t={t}
        required
      />
      <Bilingual
        label={t("Contact details", "รายละเอียดติดต่อ")}
        value={data.detail}
        change={(detail) => change({ detail })}
        t={t}
      />
      <Field
        label={t("Destination link", "ลิงก์ปลายทาง")}
        value={data.url}
        change={(url) => change({ url })}
        maxLength={1900}
        required
      />
    </>
  );
}
function SlideFields({ data, change, stage, t }) {
  return (
    <>
      <Toggle checked={data.enabled} change={(enabled) => change({ enabled })} t={t} />
      <ImageField
        slide
        t={t}
        file={data.image}
        label={
          data.image ? t("Replace banner", "เปลี่ยนภาพแบนเนอร์") : t("Select banner", "เลือกภาพแบนเนอร์")
        }
        onSelect={(f) => change({ image: stage(f) })}
      />
      <Bilingual
        label={t("Image description", "คำบรรยายภาพ")}
        value={data.alt}
        change={(alt) => change({ alt })}
        required
        t={t}
      />
      <Field
        label={t("Display time in seconds", "เวลาแสดงภาพ (วินาที)")}
        type="number"
        min={2}
        max={15}
        step={1}
        value={data.interval}
        change={(v) => change({ interval: v === "" ? null : Number(v) })}
        required
      />
    </>
  );
}
function validateDraft(section, rows, t, files) {
  for (const { id, data } of rows) {
    let label;
    if (section === "products" && !data.gallery.length)
      label = t("Choose a product photo.", "เลือกภาพสินค้า");
    if (section === "projects" && !data.images.length) label = t("Choose a room photo.", "เลือกภาพห้อง");
    if (section === "slides" && !data.image) label = t("Choose a banner image.", "เลือกภาพแบนเนอร์");
    if (label) {
      const err = new Error(id + " · " + label);
      err.item = id;
      throw err;
    }
  }
  validateContent(
    section,
    JSON.parse(
      JSON.stringify(rows, (key, value) => (files.has(value) ? "/cms-media/pending-photo.webp" : value)),
    ),
  );
}
export default function ContentEditor({ section, lang }) {
  const t = translated(lang);
  const endpoint = "/api/cms/content/" + section + "/";
  const [rows, setRows] = useState(null),
    [saved, setSaved] = useState(null),
    [revision, setRevision] = useState(null);
  const [active, setActive] = useState(""),
    [query, setQuery] = useState(""),
    [creating, setCreating] = useState(false),
    [newId, setNewId] = useState("");
  const [removal, setRemoval] = useState(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [busy, setBusy] = useState(""),
    [message, setMessage] = useState(""),
    [error, setError] = useState("");
  const [conflict, setConflict] = useState(false),
    [attempts, setAttempts] = useState(0),
    [needsCleanup, setNeedsCleanup] = useState(false);
  const staged = useRef(new Map()),
    dragging = useRef(null),
    form = useRef(null),
    busyRef = useRef(false),
    lastAttempt = useRef(null);
  const dirty = saved !== null && signature(rows) !== signature(saved);
  const selected = rows?.find((r) => r.id === active) || null;
  const mechanicsDisabled = Boolean(busy);
  const replace = useCallback((payload, preferred) => {
    const items = withoutVersion(payload.items);
    setRows(items);
    setSaved(items);
    setRevision(payload.revision);
    setActive(items.some((i) => i.id === preferred) ? preferred : items[0]?.id || "");
    setError("");
    setConflict(false);
    setAttempts(0);
    setRemoval(null);
    lastAttempt.current = null;
  }, []);
  const reload = useCallback(
    async (signal) => {
      try {
        const result = await request(endpoint, { signal });
        if (!signal?.aborted) replace(result);
      } catch (err) {
        if (!signal?.aborted) setError(err.message);
      }
    },
    [endpoint, replace],
  );
  useEffect(() => {
    const controller = new AbortController();
    setRows(null);
    setSaved(null);
    setCreating(false);
    setQuery("");
    setMessage("");
    reload(controller.signal);
    const pending = staged.current;
    return () => {
      controller.abort();
      for (const key of pending.keys()) URL.revokeObjectURL(key);
      pending.clear();
    };
  }, [reload]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  function edit(next) {
    setRows(next);
    setError("");
    setMessage("");
    setAttempts(0);
    lastAttempt.current = null;
  }
  function change(patch) {
    edit(rows.map((r) => (r.id === active ? { ...r, data: { ...r.data, ...patch } } : r)));
  }
  function reorder(index, offset) {
    let next = moved(rows, index, offset);
    if (section === "products")
      next = next.map((r, i) => ({ ...r, data: { ...r.data, displayOrder: i + 1 } }));
    edit(next);
  }
  function remove(index) {
    const item = rows[index];
    const rest = rows.filter((row) => row.id !== item.id);
    setRemoval({ item, index, wasSaved: saved.some((row) => row.id === item.id) });
    edit(rest);
    setActive(rest[Math.min(index, rest.length - 1)]?.id || "");
  }
  function undoRemoval() {
    if (!removal || rows.some((row) => row.id === removal.item.id)) return;
    const next = [...rows];
    next.splice(Math.min(removal.index, next.length), 0, removal.item);
    edit(next);
    setActive(removal.item.id);
    setRemoval(null);
  }
  function stage(file) {
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 35 * 1024 * 1024)
      throw new Error(
        t("Choose a JPEG, PNG or WebP image under 35 MB.", "เลือกภาพ JPEG, PNG หรือ WebP ขนาดไม่เกิน 35 MB"),
      );
    const key = URL.createObjectURL(file);
    staged.current.set(key, { file });
    return key;
  }
  async function removeUploads(keys) {
    let failed = false;
    for (const key of keys) {
      const entry = staged.current.get(key);
      if (!entry?.url) continue;
      try {
        await request("/api/cms/media/?url=" + encodeURIComponent(entry.url), { method: "DELETE" });
        delete entry.url;
      } catch {
        failed = true;
      }
    }
    setNeedsCleanup(failed);
    return !failed;
  }
  function release(keys) {
    for (const key of keys) {
      URL.revokeObjectURL(key);
      staged.current.delete(key);
    }
  }
  function create(e) {
    e.preventDefault();
    const id = newId.trim().toLowerCase();
    if (
      !/^[a-z0-9][a-z0-9-]{0,79}$/.test(id) ||
      ["rooms", "constructor", "prototype"].includes(id) ||
      rows.some((r) => r.id === id) ||
      saved.some((r) => r.id === id)
    ) {
      setError(
        t(
          "Choose a unique URL ID using letters, numbers and hyphens.",
          "ใช้รหัสลิงก์ที่ไม่ซ้ำ ประกอบด้วย a-z ตัวเลข และขีดกลาง",
        ),
      );
      return;
    }
    const row = newRow(section, id);
    if (section === "products")
      row.data.displayOrder = Math.max(0, ...rows.map((r) => r.data.displayOrder || 0)) + 1;
    edit([...rows, row]);
    setActive(id);
    setCreating(false);
    setQuery("");
    setLibraryOpen(false);
  }
  async function discard() {
    if (
      busyRef.current ||
      !window.confirm(
        t(
          "Discard the staged changes and reload the saved content?",
          "ยกเลิกฉบับแก้ไขและโหลดข้อมูลที่บันทึกไว้หรือไม่",
        ),
      )
    )
      return;
    busyRef.current = true;
    setBusy(t("Reloading…", "กำลังโหลด…"));
    try {
      const live = await request(endpoint);
      const keys = [...staged.current.keys()];
      const clean = await removeUploads(
        keys.filter((k) => !containsDraft(live.items, staged.current.get(k)?.url)),
      );
      release(
        keys.filter(
          (k) => !staged.current.get(k)?.url || containsDraft(live.items, staged.current.get(k)?.url),
        ),
      );
      replace(live, active);
      setMessage(
        clean ? "" : t("Some unused uploads are ready for cleanup.", "มีภาพที่ยังไม่ได้ใช้ รอกดล้างไฟล์"),
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy("");
      busyRef.current = false;
    }
  }
  async function save(e) {
    e.preventDefault();
    if (busyRef.current || !dirty || conflict) return;
    busyRef.current = true;
    setError("");
    setMessage("");
    setBusy(t("Checking changes…", "กำลังตรวจข้อมูล…"));
    try {
      validateDraft(section, rows, t, staged.current);
      let pending = structuredClone(withoutVersion(rows));
      const keys = [...staged.current.keys()].filter((k) => containsDraft(pending, k));
      for (const [i, key] of keys.entries()) {
        const entry = staged.current.get(key);
        setBusy(t("Preparing image ", "กำลังเตรียมภาพ ") + (i + 1) + " / " + keys.length);
        if (!entry.prepared) entry.prepared = await prepareImage(entry.file);
        if (!entry.width && section === "products") {
          const tmp = URL.createObjectURL(entry.prepared);
          try {
            const img = new Image();
            img.src = tmp;
            await img.decode();
            entry.width = img.naturalWidth;
          } finally {
            URL.revokeObjectURL(tmp);
          }
        }
        setBusy(t("Uploading image ", "กำลังอัปโหลดภาพ ") + (i + 1) + " / " + keys.length);
        if (!entry.url) entry.url = await uploadImage(entry.prepared);
        for (const row of pending) {
          if (section === "products")
            row.data.gallery.forEach((src, n) => {
              if (src === key) row.data.galleryWidths[n] = entry.width;
            });
        }
        pending = JSON.parse(JSON.stringify(pending, (k, v) => (v === key ? entry.url : v)));
      }
      lastAttempt.current = pending;
      setBusy(t("Saving changes…", "กำลังบันทึก…"));
      const live = await request(endpoint, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ revision, items: pending }),
      });
      replace(live, active);
      release(keys);
      const unused = [...staged.current.keys()];
      await removeUploads(unused);
      release(unused.filter((k) => !staged.current.get(k)?.url));
      setMessage(t("Changes saved to the website.", "บันทึกข้อมูลบนเว็บไซต์แล้ว"));
    } catch (err) {
      if (err.item) setActive(err.item);
      const count = err.item ? attempts : attempts + 1;
      let recovered = false;
      if (lastAttempt.current) {
        try {
          const live = await request(endpoint);
          if (signature(live.items) === signature(lastAttempt.current)) {
            const keys = [...staged.current.keys()];
            const used = keys.filter(
              (k) => staged.current.get(k).url && containsDraft(live.items, staged.current.get(k).url),
            );
            release(used);
            await removeUploads([...staged.current.keys()]);
            replace(live, active);
            setMessage(t("Changes saved to the website.", "บันทึกข้อมูลบนเว็บไซต์แล้ว"));
            recovered = true;
          } else if (live.revision !== revision) {
            setConflict(true);
          }
          if (!recovered && count >= maxAttempts) {
            await removeUploads(
              [...staged.current.keys()].filter(
                (k) => !containsDraft(live.items, staged.current.get(k)?.url),
              ),
            );
          }
        } catch {
          /* Keep uploads and drafts when the commit state is unknown. */
        }
      } else if (count >= maxAttempts) await removeUploads([...staged.current.keys()]);
      if (!recovered) {
        setError(err.message);
        setAttempts(count);
      }
    } finally {
      busyRef.current = false;
      setBusy("");
    }
  }
  if (!rows)
    return (
      <div role="status" className={styles.loading}>
        {error || t("Loading content…", "กำลังโหลดข้อมูล…")}
        {error && <button onClick={() => reload()}>{t("Try again", "ลองอีกครั้ง")}</button>}
      </div>
    );
  const needle = query.trim().toLowerCase();
  const filtered = rows.filter(
    (r) =>
      !needle ||
      [r.id, r.data.sku, titleFor(section, r, "th"), titleFor(section, r, "en")].some((v) =>
        v?.toLowerCase().includes(needle),
      ),
  );
  const preview =
    selected &&
    (section === "products"
      ? "/products/" + active + "/"
      : section === "projects"
        ? "/projects/?study=" + active
        : section === "pages" && corePages.has(active)
          ? active === "home"
            ? "/"
            : "/" + active + "/"
          : null);
  return (
    <div className={styles.editor} data-cms-dirty={dirty ? "true" : "false"}>
      <aside className={styles.library} aria-label={t(...models[section])} data-open={libraryOpen}>
        <button
          type="button"
          className={styles.picker}
          aria-expanded={libraryOpen}
          aria-controls="cms-content-library"
          onClick={() => setLibraryOpen((v) => !v)}
        >
          <span>
            <strong>
              {t(...models[section])} · {rows.length}
            </strong>
            {selected && <small>{titleFor(section, selected, lang) || selected.id}</small>}
          </span>
          <b>{libraryOpen ? t("Close", "ปิด") : t("Choose", "เลือก")}</b>
        </button>
        <div className={styles.libraryContents} id="cms-content-library">
          <div className={styles.libraryHead}>
            <strong>
              {t(...models[section])} <span>{rows.length}</span>
            </strong>
            {section !== "pages" && (
              <button
                type="button"
                disabled={mechanicsDisabled}
                onClick={() => {
                  setCreating(!creating);
                  setNewId(
                    section === "slides" || section === "settings"
                      ? section.slice(0, 3) + "-" + crypto.randomUUID().slice(0, 8)
                      : "",
                  );
                  setError("");
                }}
              >
                {creating ? t("Cancel", "ยกเลิก") : t("Add", "เพิ่ม")}
              </button>
            )}
          </div>
          {creating && (
            <form onSubmit={create} className={styles.create}>
              <Field
                label={t("Permanent URL ID", "รหัสลิงก์ถาวร")}
                value={newId}
                change={setNewId}
                placeholder="example-name"
                maxLength={80}
                required
                autoFocus
              />
              <button type="submit">{t("Create draft", "สร้างฉบับร่าง")}</button>
            </form>
          )}
          <Field label={t("Search", "ค้นหา")} type="search" value={query} change={setQuery} />
          <ul className={styles.list}>
            {filtered.map((row) => {
              const index = rows.findIndex((r) => r.id === row.id),
                src = thumbnailFor(section, row.data),
                title = titleFor(section, row, lang);
              return (
                <li
                  key={row.id}
                  draggable={!busy && !query && section !== "pages"}
                  onDragStart={() => {
                    dragging.current = row.id;
                  }}
                  onDragEnd={() => {
                    dragging.current = null;
                  }}
                  onDragOver={(e) => {
                    if (dragging.current) e.preventDefault();
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const i = rows.findIndex((r) => r.id === dragging.current);
                    dragging.current = null;
                    if (i >= 0 && i !== index) reorder(i, index - i);
                  }}
                >
                  <button
                    type="button"
                    disabled={mechanicsDisabled}
                    aria-pressed={active === row.id}
                    onClick={() => {
                      setActive(row.id);
                      setLibraryOpen(false);
                    }}
                  >
                    {src && <img src={src} alt="" loading="lazy" />}
                    <span>
                      <strong>{title || t("Untitled", "ยังไม่มีชื่อ")}</strong>
                      <small>
                        {row.data.enabled === false ? t("Hidden", "ซ่อน") : row.data.sku || row.id}
                      </small>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {!filtered.length && <p>{t("No matching items.", "ไม่พบรายการ")}</p>}
        </div>
      </aside>
      <section className={styles.detail}>
        <form ref={form} onSubmit={save}>
          <div className={styles.bar}>
            <div aria-live="polite">
              {busy || (dirty ? t("Unsaved changes", "ยังไม่ได้บันทึก") : t("Saved content", "บันทึกแล้ว"))}
            </div>
            <div>
              {dirty && (
                <button type="button" disabled={mechanicsDisabled} onClick={discard}>
                  {t("Discard edits", "ยกเลิกการแก้ไข")}
                </button>
              )}
              <button
                type="submit"
                className={styles.primary}
                disabled={!dirty || mechanicsDisabled || conflict || attempts >= maxAttempts}
              >
                {t("Save changes", "บันทึก")}
              </button>
            </div>
          </div>
          {(error || conflict) && (
            <div className={styles.error} role="alert">
              {error}
              {conflict && (
                <p>
                  {t(
                    "Another editor saved this section. Your draft is still here. Copy the changes you need, then reload the saved version.",
                    "มีการบันทึกข้อมูลใหม่ ฉบับร่างยังอยู่ คัดลอกข้อมูลที่ต้องการ แล้วโหลดฉบับล่าสุด",
                  )}
                </p>
              )}
              {attempts >= maxAttempts && !conflict && (
                <button
                  type="button"
                  disabled={mechanicsDisabled}
                  onClick={() => {
                    setAttempts(0);
                    setError("");
                  }}
                >
                  {t("Start a new attempt", "เริ่มบันทึกใหม่")}
                </button>
              )}
            </div>
          )}
          {needsCleanup && (
            <button
              type="button"
              disabled={mechanicsDisabled}
              onClick={async () => {
                try {
                  const live = await request(endpoint);
                  await removeUploads(
                    [...staged.current.keys()].filter(
                      (k) => !containsDraft(live.items, staged.current.get(k)?.url),
                    ),
                  );
                } catch (err) {
                  setError(err.message);
                }
              }}
            >
              {t("Clean unused uploads", "ล้างไฟล์ที่ไม่ได้ใช้")}
            </button>
          )}
          {message && (
            <p role="status" className={styles.success}>
              {message}
            </p>
          )}
          {removal && (
            <div role="status" className={styles.removal}>
              <span>
                <strong>{titleFor(section, removal.item, lang) || removal.item.id}</strong>
                {" · "}
                {removal.wasSaved
                  ? t(
                      "Moves to Trash when saved. Recover it within 30 days.",
                      "เมื่อบันทึก รายการจะย้ายไปถังขยะ กู้คืนได้ภายใน 30 วัน",
                    )
                  : t("Removed from this draft.", "นำออกจากฉบับร่างแล้ว")}
              </span>
              <button type="button" onClick={undoRemoval} disabled={mechanicsDisabled}>
                {t("Undo removal", "คืนรายการ")}
              </button>
            </div>
          )}
          <fieldset className={styles.formFields} disabled={mechanicsDisabled}>
            {selected ? (
              <>
                <header className={styles.recordHead}>
                  <div>
                    <h2>{titleFor(section, selected, lang) || t("Untitled item", "รายการใหม่")}</h2>
                    <small>{active}</small>
                  </div>
                  {preview && saved.some((r) => r.id === active) && (
                    <a
                      className={styles.link}
                      href={(lang === "en" ? "/en" : "") + preview}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {t("View page", "ดูหน้าเว็บ")}
                    </a>
                  )}
                </header>
                {section === "products" && (
                  <ProductFields data={selected.data} change={change} t={t} stage={stage} />
                )}
                {section === "projects" && (
                  <ProjectFields id={active} data={selected.data} change={change} t={t} stage={stage} />
                )}
                {section === "slides" && (
                  <SlideFields data={selected.data} change={change} stage={stage} t={t} />
                )}
                {section === "pages" && <MetadataFields data={selected.data} change={change} t={t} />}
                {section === "settings" && <ChannelFields data={selected.data} change={change} t={t} />}
                {section !== "pages" && (
                  <footer className={styles.itemActions}>
                    <OrderButtons
                      index={rows.findIndex((r) => r.id === active)}
                      count={rows.length}
                      move={reorder}
                      t={t}
                      remove={remove}
                    />
                  </footer>
                )}
              </>
            ) : (
              <p>{t("Add the first item to this section.", "เพิ่มรายการแรกในส่วนนี้")}</p>
            )}
          </fieldset>
        </form>
      </section>
    </div>
  );
}
