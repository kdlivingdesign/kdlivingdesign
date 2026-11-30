"use client";

import { useRef, useState } from "react";
import Link from "@/components/StorefrontLink";
import Icon from "../../components/Icon";
import { PhotoViewport, PhotoZoomButton } from "../../components/PhotoZoom";
import { setQuery, useInteractionReady, useQuery } from "../../components/QueryState";
import { productImageProps } from "../../lib/productImages";
import { productSearchName } from "../../lib/productNames";
import { productAvailability } from "../../lib/productAvailability";
import { getStartingVariant, packPriceLabel, rooms, widthInCentimetres } from "../../lib/products";
import { asset, href, money, tr } from "../../lib/site";

import ProductCard from "./ProductCard";

function Gallery({ product, lang, slide }) {
  const dialog = useRef(null);
  const expand = useRef(null);
  const close = useRef(null);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [actualSize, setActualSize] = useState(false);
  const t = (en, th) => tr(lang, en, th);
  const captions = product.galleryCaptions.map(([en, th]) => t(en, th));
  const count = product.gallery.length;
  const label = product.name + " · " + captions[slide];
  const position = String(slide + 1).padStart(2, "0");
  const total = String(count).padStart(2, "0");
  const sizes = "(max-width: 760px) calc(100vw - 3.5rem), 57vw";
  const mainImage = productImageProps(product, slide, sizes);

  function selectSlide(index) {
    const nextSlide = (index + count) % count;
    if (nextSlide !== slide) setQuery({ view: nextSlide === 0 ? null : nextSlide + 1 });
  }

  function thumbnails(zoom) {
    return product.gallery.map((image, index) => (
      <button key={image} type="button" className={zoom ? "zoom-choice" : "thumb"}
        data-slide={index} onClick={() => selectSlide(index)}
        aria-pressed={index === slide} aria-label={captions[index]}>
        <img src={product.galleryThumbnails?.[index] || image} alt="" decoding="async" />
        {!zoom && <span>{captions[index]}</span>}
      </button>
    ));
  }

  function navigateImages(event) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next = (slide + (event.key === "ArrowLeft" ? -1 : 1) + count) % count;
    selectSlide(next);
    if (event.target.closest(".zoom-choice")) {
      dialog.current.querySelector('[data-slide="' + next + '"]')?.focus({ preventScroll: true });
    }
  }

  function openGallery() {
    dialog.current.showModal();
    setGalleryOpen(true);
    close.current.focus({ preventScroll: true });
  }

  return (
    <div className="detail-gallery">
      <button ref={expand} type="button" className="detail-photo" onClick={openGallery}
        aria-haspopup="dialog" aria-controls="product-photo-viewer" aria-label={(count > 1 ? position + " / " + total + " · " : "") + t("Enlarge photo", "ขยายภาพ") + " · " + label}>
        <img className="gallery-hero" {...mainImage} alt={label} />
        {count > 1 && <span className="photo-counter" aria-hidden="true"><b>{position}</b> / {total}</span>}
        <span className="photo-expand" aria-hidden="true"><Icon name="expand" size={18} /></span>
      </button>
      {count > 1 && <div className="thumbs" role="group" aria-label={t("Product photos", "ภาพสินค้า")}>
        {thumbnails(false)}
      </div>}

      <dialog ref={dialog} id="product-photo-viewer" className="image-lightbox" onKeyDown={navigateImages}
        aria-label={t(product.shortName + " photos", "ภาพสินค้า " + product.shortName)}
        onClick={event => { if (event.target === dialog.current) dialog.current.close(); }}
        onClose={() => {
          setGalleryOpen(false);
          setActualSize(false);
          expand.current?.focus({ preventScroll: true });
        }}>
        <div className="lightbox-panel">
          <header>
            <span lang="en">{product.shortName}</span>
            <PhotoZoomButton lang={lang} actualSize={actualSize} controls="product-photo-viewport" onToggle={() => setActualSize(!actualSize)} />
            <button ref={close} type="button" className="lightbox-close"
              aria-label={t("Close photos", "ปิดภาพขยาย")} onClick={() => dialog.current.close()}>
              <Icon name="close" size={20} />
            </button>
          </header>
          {galleryOpen && <PhotoViewport id="product-photo-viewport" lang={lang} actualSize={actualSize}
            src={product.gallery[slide]} alt={label} imageClassName="lightbox-image" />}
          <div className="lightbox-controls">
            {count > 1 && <div className="zoom-views" role="group" aria-label={t("Choose a photo", "เลือกภาพ")}>
              {thumbnails(true)}
            </div>}
            <span className="lightbox-caption" role="status">{captions[slide]}</span>

          </div>
        </div>
      </dialog>
    </div>
  );
}

function Specification({ icon, label, value }) {
  return (
    <div>
      <dt><Icon name={icon} size={18} /><span>{label}</span></dt>
      <dd>{value}</dd>
    </div>
  );
}

export default function ProductDetail({ lang, product, products, channels, initialQuery }) {
  const facebookPageUrl=channels.find(c=>c.enabled&&c.type==="facebook")?.url;
  const query = useQuery();
  const ready = useInteractionReady();
  function selectionParam(key) {
    if (ready) return query.get(key);
    const value = initialQuery?.[key];
    return Array.isArray(value) ? value[0] : value;
  }
  const t = (en, th) => tr(lang, en, th);
  const variant = product.variants?.find(option => option.sku === selectionParam("variant")) || getStartingVariant(product);
  const selected = variant || product;
  const availability = productAvailability(selected, lang);
  const catalogPage = variant?.page ?? product.page;
  const sheetBase = asset("products/pages/page-" + catalogPage);
  const sheetTitle = t("Catalog page ", "แคตตาล็อกหน้า ") + catalogPage;
  const extraSpecs = [...(product.details ?? []), ...(variant?.details ?? [])];
  const requestedView = Number(selectionParam("view"));
  const slide = Number.isInteger(requestedView) && requestedView > 0 && requestedView <= product.gallery.length ? requestedView - 1 : 0;
  const room = rooms[product.category];
  const titleWords = product.name.split(" ");
  const lastWord = titleWords.pop();
  const enquiry = href(lang, "contact", { id: product.id, ...(variant ? { variant: variant.sku } : {}) }) + "#consultation";
  const related = products.filter(piece => piece.id !== product.id)
    .sort((a, b) => Number(b.category === product.category) - Number(a.category === product.category)).slice(0, 3);

  return (
    <>
      <nav className="crumbs" aria-label={t("Breadcrumb", "ตำแหน่งหน้าเว็บ")}>
        <Link href={href(lang, "products")}>{t("Furniture", "เฟอร์นิเจอร์")}</Link><i aria-hidden="true" />
        <Link href={href(lang, "room", { room: product.category })}>{room[lang]}</Link><i aria-hidden="true" />
        <span lang="en" aria-current="page">{product.shortName}</span>
      </nav>
      <section className="product-detail" aria-labelledby="detail-title">
        <div className="detail-heading">
          <p className="detail-brand">
            <Icon name={room.icon} size={19} /> QUANU
          </p>
          <h1 id="detail-title" lang="en">
            {lang === "th" && <span className="product-type" lang="th">{productSearchName(lang, product)} </span>}
            {titleWords.join(" ")} <em>{lastWord}</em>
          </h1>
          <div className="price-block" aria-live="polite" aria-atomic="true">
            <span>{money(selected.price)}{packPriceLabel(product, lang)}</span>
            <small>{variant ? t(variant.label + " only", "เฉพาะ" + variant.labelTh) : t("Catalog price", "ราคาในแคตตาล็อก")} · {widthInCentimetres(selected, lang)}{availability && " · " + availability.label}</small>
          </div>
          {variant && (
            <div className="variants" role="group" aria-label={t("Choose an option", "เลือกแบบ")}>
              {product.variants.map(option => {
                const active = option.sku === selected.sku;
                return (
                  <Link key={option.sku} className={active ? "selected" : undefined} data-variant={option.sku}
                    href={href(lang, "product", { id: product.id, variant: option.sku, ...(slide ? { view: slide + 1 } : {}) })}
                    aria-current={active ? "true" : undefined}
                    onNavigate={event => {
                      event.preventDefault();
                      if (!active) setQuery({ variant: option.sku }, { replace: false });
                    }}>
                    <span>{t(option.label, option.labelTh)}{active && <Icon name="check" size={14} />}</span>
                    <strong>{money(option.price)}</strong>
                  </Link>
                );
              })}
            </div>
          )}
          <div className="detail-actions">
            <Link className="button enquiry" href={enquiry}>
              <Icon name="message" size={18} /><span>{t("Ask about price and stock", "สอบถามราคาและสต็อก")}</span>
            </Link>
          </div>
        </div>
        <Gallery lang={lang} product={product} slide={slide} />
        <div className="detail-copy">
          <p className="piece-description">{t(product.description, product.th)}</p>
          <dl className="specs">
            <Specification icon={product.materialIcon} label={t("Material", "วัสดุ")} value={t(product.material, product.materialTh)} />
            <Specification icon="ruler" label={t("Dimensions", "ขนาด")} value={t(selected.dimensions, selected.dimensionsTh)} />
            <Specification icon="tag" label={t("Model code", "รหัสรุ่น")} value={selected.sku} />
          </dl>
          {!!extraSpecs.length && <details className="more-specs">
            <summary>{t("More specifications", "ข้อมูลจำเพาะเพิ่มเติม")}</summary>
            <dl className="specs">
              {extraSpecs.map((detail, index) => <div key={index}>
                <dt>{t(...detail.label)}</dt><dd>{t(...detail.value)}</dd>
              </div>)}
            </dl>
          </details>}
          <div className="detail-links">
            {facebookPageUrl && <a className="catalog-page" href={facebookPageUrl} target="_blank" rel="noopener noreferrer">
              <Icon name="facebook" size={17} /><span>{t("Facebook page", "เพจ Facebook")}</span>
            </a>}
            <Link className="text-link delivery-detail-link" href={href(lang, "delivery")}>
              {t("Check delivery to the North and Isan", "เช็กการจัดส่งไปภาคเหนือและภาคอีสาน")}
            </Link>
          </div>
        </div>
        {catalogPage && <section className="catalog-sheet" aria-label={sheetTitle}>
          <header>
            <a className="catalog-page" href={asset("products/quanu-catalog.pdf") + "#page=" + catalogPage}
              target="_blank" rel="noopener">
              <Icon name="book" size={17} /><span>{t("Open catalog PDF (17 MB)", "เปิดแคตตาล็อก PDF (17 MB)")}</span>
            </a>
          </header>
          <a className="catalog-sheet-image" href={sheetBase + ".webp"} target="_blank" rel="noopener"
            aria-label={t("Open full-size catalog page for ", "เปิดภาพแคตตาล็อกขนาดเต็มของรุ่น ") + product.shortName}>
            <img src={sheetBase + ".webp"} srcSet={sheetBase + "-640.webp 640w, " + sheetBase + ".webp 1126w"}
              sizes="auto, (max-width: 760px) calc(100vw - 2.75rem), min(90vw, 56rem, 1126px)"
              width={1126} height={1593} loading="lazy" decoding="async"
              alt={sheetTitle + " · " + product.name} />
          </a>
        </section>}
      </section>
      <section className="section-wrap related">
        <div className="section-heading">
          <h2>{t("Related products", "สินค้าที่เกี่ยวข้อง")}</h2>
          <Link className="text-link" href={href(lang, "products")}>{t("View all", "ดูสินค้าทั้งหมด")}</Link>
        </div>
        <div className="product-grid">
          {related.map(piece => <ProductCard key={piece.id} product={piece} lang={lang} />)}
        </div>
      </section>
    </>
  );
}
