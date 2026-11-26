"use client";

import { useState } from "react";
import styles from "./editor.module.css";

export const translated = (lang) => (en, th) => (lang === "th" ? th : en);
export const localized = (en = "", th = "") => ({ th, en });
export const imageUrl = (src) => (!src || /^(?:\/|blob:)/.test(src) ? src : "/assets/" + src);
export const models = {
  products: ["Products", "สินค้า"],
  projects: ["Room studies", "ตัวอย่างห้อง"],
  slides: ["Homepage slides", "ภาพสไลด์หน้าแรก"],
  pages: ["Website pages", "หน้าเว็บไซต์"],
  settings: ["Contact channels", "ช่องทางติดต่อ"],
};
export function titleFor(section, item, lang) {
  const d = item.data,
    i = lang === "th" ? 1 : 0;
  if (section === "products") return (lang === "th" && d.nameTh) || d.name;
  if (section === "projects") return d.title?.[i];
  return (section === "slides" ? d.alt : section === "settings" ? d.label : d.title)?.[lang];
}
export function thumbnailFor(section, d) {
  if (section === "products") return d.galleryThumbnails?.[0] || d.image;
  if (section === "projects") return imageUrl(d.images[0]?.file);
  if (section === "slides") return d.image;
  return "";
}
export function Field({ label, value, change, area = false, type = "text", options, ...props }) {
  const common = { value: value ?? "", onChange: (e) => change(e.target.value), ...props };
  return (
    <label className={styles.field}>
      <span>{label}</span>
      {options ? (
        <select {...common}>
          {options.map(([v, text]) => (
            <option key={v} value={v}>
              {text}
            </option>
          ))}
        </select>
      ) : area ? (
        <textarea rows={3} {...common} />
      ) : (
        <input type={type} {...common} />
      )}
    </label>
  );
}
export function Bilingual({ label, value, change, area, t, required = false }) {
  return (
    <fieldset className={styles.bi}>
      <legend>{label}</legend>
      <div className={styles.pair}>
        {["th", "en"].map((lang) => (
          <Field
            key={lang}
            label={lang === "th" ? "ภาษาไทย" : "English"}
            lang={lang}
            value={value?.[lang]}
            area={area}
            required={required}
            maxLength={2800}
            change={(next) => change({ ...value, [lang]: next })}
          />
        ))}
      </div>
    </fieldset>
  );
}
export function Pair({ value, change, ...props }) {
  return (
    <Bilingual
      {...props}
      value={{ en: value?.[0], th: value?.[1] }}
      change={(next) => change([next.en, next.th])}
    />
  );
}
export function ImageField({ file, onSelect, t, label, slide = false }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className={styles.imageField}>
      {file &&
        (slide ? (
          <div className={styles.crops}>
            {[
              ["Desktop", "เดสก์ท็อป"],
              ["Mobile", "มือถือ"],
            ].map(([en, th], i) => (
              <figure key={en}>
                <img
                  src={imageUrl(file)}
                  alt=""
                  className={i ? styles.mobileCrop : styles.desktopCrop}
                />
                <figcaption>
                  {t(en, th)} · {i ? "16:9" : "3:1"}
                </figcaption>
              </figure>
            ))}
          </div>
        ) : (
          <img className={styles.photo} src={imageUrl(file)} alt="" />
        ))}
      <label className={styles.file}>
        <span>{label ?? t("Choose image", "เลือกภาพ")}</span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={busy}
          onChange={async (e) => {
            const input = e.currentTarget;
            const f = input.files?.[0];
            input.value = "";
            if (!f) return;
            setBusy(true);
            setError("");
            try {
              await onSelect(f);
            } catch (err) {
              setError(err.message);
            } finally {
              setBusy(false);
            }
          }}
        />
      </label>
      {busy && <small role="status">{t("Preparing image…", "กำลังเตรียมภาพ…")}</small>}
      {error && <small role="alert">{error}</small>}
    </div>
  );
}
export function Toggle({ checked, change, t }) {
  return (
    <label className={styles.toggle}>
      <input type="checkbox" checked={checked} onChange={(e) => change(e.target.checked)} />
      {t("Show on website", "แสดงบนเว็บไซต์")}
    </label>
  );
}
export function OrderButtons({ index, count, move, remove, t }) {
  return (
    <div className={styles.rowActions}>
      <button type="button" disabled={index === 0} onClick={() => move(index, -1)}>
        {t("Move up", "เลื่อนขึ้น")}
      </button>
      <button type="button" disabled={index === count - 1} onClick={() => move(index, 1)}>
        {t("Move down", "เลื่อนลง")}
      </button>
      {remove && (
        <button type="button" onClick={() => remove(index)} className={styles.danger}>
          {t("Remove", "นำออก")}
        </button>
      )}
    </div>
  );
}
export function moved(list, i, step) {
  const next = [...list],
    target = i + step;
  if (i < 0 || target < 0 || target >= next.length) return next;
  next.splice(target, 0, next.splice(i, 1)[0]);
  return next;
}
export function SpecificationFields({ items = [], change, t }) {
  const update = (i, key, val) => change(items.map((s, n) => (n === i ? { ...s, [key]: val } : s)));
  return (
    <details className={styles.group}>
      <summary>
        {t("Specifications", "รายละเอียดเพิ่มเติม")} ({items.length})
      </summary>
      {items.map((spec, i) => (
        <div key={i} className={styles.nested}>
          <Pair
            label={t("Attribute", "หัวข้อ")}
            value={spec.label}
            change={(v) => update(i, "label", v)}
            t={t}
            required
          />
          <Pair
            label={t("Value", "ข้อมูล")}
            value={spec.value}
            change={(v) => update(i, "value", v)}
            t={t}
            required
          />
          <OrderButtons
            index={i}
            count={items.length}
            move={(n, d) => change(moved(items, n, d))}
            remove={(n) => change(items.filter((_, k) => k !== n))}
            t={t}
          />
        </div>
      ))}
      <button type="button" onClick={() => change([...items, { label: ["", ""], value: ["", ""] }])}>
        {t("Add specification", "เพิ่มรายละเอียด")}
      </button>
    </details>
  );
}
