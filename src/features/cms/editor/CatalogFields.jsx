"use client";

import { Bilingual, Field, ImageField, OrderButtons, Pair, SpecificationFields, moved } from "./fields";
import styles from "./editor.module.css";
import { sheetNumbers } from "../../../../cms/server/content-validation.mjs";
import { availabilityOptions } from "../../../lib/productAvailability";

export function blankProduct(id) {
  return {
    id,
    name: "",
    nameTh: "",
    shortName: "",
    typeTh: "",
    category: "Living",
    sku: "",
    price: 0,
    page: null,
    material: "",
    materialTh: "",
    materialIcon: "wood",
    dimensions: "",
    dimensionsTh: "",
    description: "",
    th: "",
    image: "",
    gallery: [],
    galleryWidths: [],
    galleryCaptions: [],
    galleryThumbnails: [],
    variants: [],
    details: [],
  };
}
function Combo({ data, keys, change, ...props }) {
  return (
    <Bilingual
      {...props}
      value={{ en: data[keys[0]], th: data[keys[1]] }}
      change={(v) => change({ [keys[0]]: v.en, [keys[1]]: v.th })}
    />
  );
}
function GalleryFields({ data: p, change, stage, t }) {
  const pics = p.gallery.map((src, i) => ({
    src,
    width: p.galleryWidths[i],
    caption: p.galleryCaptions[i],
    thumb: p.galleryThumbnails?.[i] || src,
  }));
  const apply = (rows) =>
    change({
      image: rows[0]?.src ?? "",
      gallery: rows.map((r) => r.src),
      galleryWidths: rows.map((r) => r.width),
      galleryCaptions: rows.map((r) => r.caption),
      galleryThumbnails: rows.map((r) => r.thumb),
    });
  const update = (i, patch) => apply(pics.map((r, n) => (n === i ? { ...r, ...patch } : r)));
  return (
    <details className={styles.group} open={!pics.length || undefined}>
      <summary>
        {t("Product photos", "ภาพสินค้า")} ({pics.length})
      </summary>
      {pics.map((pic, i) => (
        <div className={styles.nested} key={i}>
          <div className={styles.heading}>
            <strong>
              {i + 1}. {i === 0 ? t("Cover image", "ภาพปก") : t("Gallery image", "ภาพในแกลเลอรี")}
            </strong>
          </div>
          <ImageField
            file={pic.src}
            t={t}
            label={t("Replace image", "เปลี่ยนภาพ")}
            onSelect={(file) => {
              const src = stage(file);
              update(i, { src, thumb: src, width: 1 });
            }}
          />
          <Pair
            t={t}
            label={t("Caption", "คำบรรยายภาพ")}
            value={pic.caption}
            change={(v) => update(i, { caption: v })}
            required
          />
          <OrderButtons
            t={t}
            index={i}
            count={pics.length}
            move={(n, d) => apply(moved(pics, n, d))}
            remove={(n) => apply(pics.filter((_, k) => n !== k))}
          />
        </div>
      ))}
      <ImageField
        t={t}
        label={t("Add gallery image", "เพิ่มภาพสินค้า")}
        onSelect={(file) => {
          const src = stage(file);
          apply([...pics, { src, thumb: src, width: 1, caption: ["", ""] }]);
        }}
      />
    </details>
  );
}
function AvailabilityField({ value, change, t }) {
  return (
    <Field
      label={t("Stock status", "สถานะสต็อก")}
      value={value}
      change={next => change(next || undefined)}
      options={[
        ["", t("Unconfirmed", "ยังไม่ยืนยัน")],
        ...availabilityOptions.map(option => [option.code, t(option.en, option.th)]),
      ]}
    />
  );
}
function Variants({ data: p, change, t }) {
  const variants = p.variants ?? [];
  const update = (i, patch) =>
    change({ variants: variants.map((v, n) => (n === i ? { ...v, ...patch } : v)) });
  return (
    <details className={styles.group}>
      <summary>
        {t("Sizes and variants", "ขนาดและตัวเลือก")} ({variants.length})
      </summary>
      {variants.map((v, i) => (
        <div key={i} className={styles.nested}>
          <strong>{v.labelTh || v.label || t("New variant", "ตัวเลือกใหม่")}</strong>
          <Combo
            t={t}
            label={t("Option name", "ชื่อตัวเลือก")}
            data={v}
            keys={["label", "labelTh"]}
            change={(patch) => update(i, patch)}
            required
          />
          <div className={styles.pair}>
            <Field label="SKU" value={v.sku} change={(next) => update(i, { sku: next, availability: undefined })} required />
            <Field
              label={t("Price (THB)", "ราคา (บาท)")}
              type="number"
              min="0"
              step="0.01"
              value={v.price}
              change={(next) => update(i, { price: next === "" ? null : Number(next) })}
              required
            />
          </div>
          <AvailabilityField value={v.availability} change={availability => update(i, { availability })} t={t} />
          <Combo
            t={t}
            label={t("Dimensions", "ขนาด")}
            data={v}
            keys={["dimensions", "dimensionsTh"]}
            change={(patch) => update(i, patch)}
            required
          />
          <SpecificationFields t={t} items={v.details} change={(next) => update(i, { details: next })} />
          <OrderButtons
            index={i}
            count={variants.length}
            move={(n, d) => change({ variants: moved(variants, n, d) })}
            remove={(n) => change({ variants: variants.filter((_, k) => n !== k) })}
            t={t}
          />
        </div>
      ))}
      <button
        type="button"
        onClick={() =>
          change({
            availability: undefined,
            variants: [
              ...variants,
              {
                label: "",
                labelTh: "",
                sku: "",
                price: 0,
                dimensions: "",
                dimensionsTh: "",
                details: [],
              },
            ],
          })
        }
      >
        {t("Add variant", "เพิ่มตัวเลือก")}
      </button>
    </details>
  );
}
export function ProductFields({ data, change, stage, t }) {
  const field = (key, label, props = {}) => (
    <Field label={label} value={data[key]} change={(v) => change({ [key]: v })} required {...props} />
  );
  return (
    <>
      <Combo
        t={t}
        label={t("Product name", "ชื่อสินค้า")}
        data={data}
        keys={["name", "nameTh"]}
        change={change}
        required
      />
      <div className={styles.pair}>
        {field("shortName", t("Short English name", "ชื่อรุ่นย่อภาษาอังกฤษ"))}
        {field("typeTh", t("Product type in Thai", "ประเภทสินค้าภาษาไทย"))}
      </div>
      <div className={styles.pair}>
        <Field label="SKU" value={data.sku} change={sku => change({ sku, availability: undefined })} required />
        {field("category", t("Room", "ห้อง"), {
          options: [
            ["Living", t("Living room", "ห้องนั่งเล่น")],
            ["Dining", t("Dining room", "ห้องอาหาร")],
            ["Bedroom", t("Bedroom", "ห้องนอน")],
          ],
        })}
      </div>
      <div className={styles.pair}>
        <Field
          type="number"
          label={t("Price (THB)", "ราคา (บาท)")}
          min="0"
          step="0.01"
          value={data.price}
          change={(v) => change({ price: v === "" ? null : Number(v) })}
          required
        />
        <Field
          type="number"
          label={t("Units per pack (optional)", "จำนวนชิ้นต่อชุด (ถ้ามี)")}
          min="1"
          step="1"
          value={data.packSize}
          change={(v) => change({ packSize: v ? Number(v) : null })}
        />
      </div>
      {!data.variants?.length && (
        <AvailabilityField value={data.availability} change={availability => change({ availability })} t={t} />
      )}
      <Combo
        t={t}
        label={t("Description", "คำอธิบาย")}
        data={data}
        keys={["description", "th"]}
        change={change}
        area
        required
      />
      <Combo
        t={t}
        label={t("Material", "วัสดุ")}
        data={data}
        keys={["material", "materialTh"]}
        change={change}
        required
      />
      <Combo
        t={t}
        label={t("Dimensions", "ขนาด")}
        data={data}
        keys={["dimensions", "dimensionsTh"]}
        change={change}
        required
      />
      <Field
        label={t("PDF catalog sheet", "หน้าแคตตาล็อก PDF")}
        value={data.page}
        change={(v) => change({ page: v ? Number(v) : null })}
        options={[
          ["", t("No catalog sheet", "ไม่มีหน้าแคตตาล็อก")],
          ...sheetNumbers.map((n) => [n, t("Page ", "หน้า ") + n]),
        ]}
      />
      {data.page && (
        <a
          className={styles.link}
          href={"/assets/products/quanu-catalog.pdf#page=" + data.page}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t("Open catalog page", "ดูหน้าแคตตาล็อก")}
        </a>
      )}
      <GalleryFields data={data} change={change} stage={stage} t={t} />
      <Variants data={data} change={change} t={t} />
      <SpecificationFields items={data.details} change={(next) => change({ details: next })} t={t} />
    </>
  );
}
export function ProjectFields({ id, data, change, stage, t }) {
  const photos = data.images;
  const apply = (images) => change({ images });
  const update = (i, patch) =>
    apply(photos.map((photo, n) => (n === i ? { ...photo, ...patch } : photo)));
  const add = (file) => {
    const n =
      Math.max(
        0,
        ...photos.map((p, i) => p.photoNumber ?? i + 1),
        id === "builtin" ? 3 : id === "dining" ? 2 : 0,
      ) + 1;
    apply([
      ...photos,
      { file: stage(file), photoNumber: n, title: ["", ""], description: ["", ""], position: "50% 50%" },
    ]);
  };
  return (
    <>
      <Pair
        label={t("Room title", "ชื่อห้อง")}
        value={data.title}
        change={(title) => change({ title })}
        t={t}
        required
      />
      <Pair
        label={t("Navigation label", "ชื่อในเมนู")}
        value={data.label}
        change={(label) => change({ label })}
        t={t}
        required
      />
      <Field
        label={t("Room icon", "ไอคอนห้อง")}
        value={data.icon}
        change={(icon) => change({ icon })}
        options={[
          ["sofa", t("Sofa", "โซฟา")],
          ["layers", t("Built-ins", "บิวท์อิน")],
          ["dining", t("Dining table", "โต๊ะอาหาร")],
          ["bed", t("Bed", "เตียง")],
          ["cabinet", t("Cabinet", "ตู้")],
        ]}
      />
      <section className={styles.group}>
        <h3>
          {t("Room photos", "ภาพห้อง")} ({photos.length})
        </h3>
        {photos.map((p, i) => (
          <details key={p.photoNumber ?? i} className={styles.nested}>
            <summary>
              {i + 1}. {p.title[t("en", "th") === "th" ? 1 : 0] || t("New photo", "ภาพใหม่")}
            </summary>
            <ImageField
              file={p.file}
              t={t}
              label={t("Replace room photo", "เปลี่ยนภาพห้อง")}
              onSelect={(f) => update(i, { file: stage(f), railThumbnail: undefined })}
            />
            <Pair
              label={t("Photo title", "ชื่อภาพ")}
              value={p.title}
              change={(title) => update(i, { title })}
              t={t}
              required
            />
            <Pair
              label={t("Description", "คำบรรยาย")}
              value={p.description}
              change={(description) => update(i, { description })}
              t={t}
              area
              required
            />
            <div className={styles.pair}>
              {["X", "Y"].map((axis, n) => (
                <Field
                  key={axis}
                  label={t("Focus " + axis, "จุดโฟกัส " + axis) + " (%)"}
                  value={parseInt(p.position.split(" ")[n])}
                  min={0}
                  max={100}
                  type="number"
                  change={(v) => {
                    const pos = p.position.split(" ");
                    pos[n] = Math.max(0, Math.min(100, Number(v))) + "%";
                    update(i, { position: pos.join(" ") });
                  }}
                />
              ))}
            </div>
            <OrderButtons
              t={t}
              index={i}
              count={photos.length}
              move={(n, d) => apply(moved(photos, n, d))}
              remove={(n) => apply(photos.filter((_, k) => n !== k))}
            />
          </details>
        ))}
        <ImageField t={t} label={t("Add room photo", "เพิ่มภาพห้อง")} onSelect={add} />
      </section>
    </>
  );
}
