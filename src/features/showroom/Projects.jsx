"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Icon from "../../components/Icon";
import { PhotoViewport, PhotoZoomButton } from "../../components/PhotoZoom";
import { useInteractionReady, useQuery, setQuery } from "../../components/QueryState";
import { asset, href, tr } from "../../lib/site";
import FilmPlayer from "./FilmPlayer";
import ShowroomThumbnail, { mainPhotoProps } from "./ShowroomThumbnail";
import { getStudyPhoto } from "./studyPhoto";

function Thumbnails({ lang, images, selected, onSelect, inDialog = false }) {
  const strip = useRef(null);
  const ready = useInteractionReady();
  useEffect(() => {
    const list = strip.current;
    const button = list.children[selected];
    if (!button || !list.clientWidth) return;
    const item = button.getBoundingClientRect();
    const bounds = list.getBoundingClientRect();
    if (item.left < bounds.left) list.scrollLeft += item.left - bounds.left;
    else if (item.right > bounds.right) list.scrollLeft += item.right - bounds.right;
    if (item.top < bounds.top) list.scrollTop += item.top - bounds.top;
    else if (item.bottom > bounds.bottom) list.scrollTop += item.bottom - bounds.bottom;
  }, [selected, images]);
  return (
    <div
      ref={strip}
      className={inDialog ? "dialog-thumbs" : "archive-thumbs"}
      role="group"
      aria-label={tr(lang, "Choose a photo", "เลือกรูป")}
    >
      {images.map((photo, index) => {
        const title = tr(lang, ...photo.title);
        return (
          <button key={photo.file} type="button" data-photo={index} disabled={!ready}
            aria-label={title} aria-pressed={index === selected} onClick={() => onSelect(index)}>
            <ShowroomThumbnail photo={photo} compact={inDialog} wide={!inDialog && images.length === 1} />
            {!inDialog && <span>{title}</span>}
          </button>
        );
      })}
    </div>
  );
}

export default function Projects({ lang, studies, copy }) {
  const query = useQuery();
  const ready = useInteractionReady();
  const dialog = useRef(null);
  const opener = useRef(null);
  const close = useRef(null);
  const [actualSize, setActualSize] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const t = (en, th) => tr(lang, en, th);
  const requested = query.get("study");
  const requestedStudy = Object.hasOwn(studies, requested) ? requested : Object.keys(studies)[0];
  const chosen =
    getStudyPhoto(requestedStudy, Number(query.get("photo")), studies) || getStudyPhoto(requestedStudy, studies[requestedStudy]?.images[0]?.photoNumber ?? 1, studies);
  if (!chosen) return <section className="section-wrap"><h1>{copy.title[lang]}</h1><p>{copy.intro[lang]}</p></section>;
  const { studyId, study, photo, photoNumber, index: selected } = chosen;
  const count = study.images.length;
  const title = t(...photo.title);
  const description = t(...photo.description);
  const enquiry = href(lang, "contact", { topic: studyId === "builtin" ? "built-in" : "furniture", study: studyId, photo: photoNumber }) + "#consultation";
  const counter = [selected + 1, count].map(number => String(number).padStart(2, "0")).join(" / ");

  function selectPhoto(index) {
    if (index !== selected) setQuery({ study: studyId, photo: String(study.images[index].photoNumber ?? index + 1) });
  }

  function handleDialogKey(event) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const index = (selected + (event.key === "ArrowLeft" ? -1 : 1) + count) % count;
    selectPhoto(index);
    dialog.current.querySelector('[data-photo="' + index + '"]').focus();
  }

  function dismissBackdrop(event) {
    if (event.target !== event.currentTarget) return;
    const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
      dialog.current.close();
    }
  }

  return (
    <>
      <section className="room-archive" data-study={studyId}>
        <header className="archive-head">
          <div>
            <h1>{copy.title[lang]}</h1>{copy.intro[lang] && <p>{copy.intro[lang]}</p>}
          </div>
          <nav className="archive-nav" aria-label={t("Choose a room", "เลือกห้อง")}>
            {Object.entries(studies).map(([key, room]) => (
              <Link key={key} href={href(lang, "projects", { study: key })}
                aria-current={key === studyId ? "page" : undefined} scroll={false}>
                <Icon name={room.icon} size={21} /><span>{t(...room.label)}</span>
              </Link>
            ))}
          </nav>
        </header>
        <figure className="archive-spread" id="selected-design">
          <button ref={opener} className="archive-main" type="button" disabled={!ready}
            aria-label={t("Enlarge photo", "ขยายรูป")} aria-haspopup="dialog"
            aria-controls="full-image" aria-describedby="selected-image-title"
            onClick={() => {
              setDialogOpen(true);
              dialog.current.showModal();
              close.current.focus({ preventScroll: true });
            }}>
            <img {...mainPhotoProps(photo.file)} alt={description} style={{ objectPosition: photo.position }} />
            <span className="print-expand"><Icon name="expand" size={18} /></span>
          </button>
          <div className="archive-rail">
            <div className="rail-title"><Icon name={study.icon} size={24} /><h2>{t(...study.title)}</h2><span>{t(`${count} photos`, `${count} ภาพ`)}</span></div>
            <Thumbnails lang={lang} images={study.images} selected={selected} onSelect={selectPhoto} />
          </div>
          <figcaption>
            <div className="archive-caption-title" aria-live="polite" aria-atomic="true">
              <strong id="selected-image-title">{title}</strong><small>{counter}</small>
            </div>
            <p>{description}</p>
            <Link className="text-link design-enquiry" href={enquiry}>
              <Icon name="message" size={17} />{t("Ask about this design", "สอบถามแบบนี้")}
            </Link>
          </figcaption>
        </figure>
      </section>
      <section className="archive-film">
        <div>
          <h2>{lang === "th" ? "งานบิวท์อินในจังหวัดขอนแก่น" : <>Custom built-ins in <em>Khon Kaen</em></>}</h2>
          <p className="lead">{t(
            "See TV walls, shelving and hidden lighting in the showroom video. For a project in Khon Kaen province, send your district, a room photo and the width of your wall to discuss a quote.",
            "ในวิดีโอมีตัวอย่างผนังทีวี ชั้นวาง และไฟซ่อน หากสนใจทำบิวท์อินในจังหวัดขอนแก่น แจ้งอำเภอ พร้อมส่งรูปห้องและความกว้างของผนังเพื่อสอบถามราคา"
          )}</p>
          <Link href={href(lang, "contact", { topic: "built-in" }) + "#consultation"}>
            <Icon name="message" size={16} />{t("Discuss built-ins", "ปรึกษางานบิวท์อิน")}
          </Link>
        </div>
        <FilmPlayer lang={lang} className="archive-film-player" poster="builtin-tv-wall-restored.webp"
          file="built-in-film.mp4" label={t("Showroom built-ins video", "วิดีโองานบิวท์อินในโชว์รูม")} />
      </section>
      <dialog ref={dialog} id="full-image" className="archive-dialog" aria-labelledby="dialog-title"
        onClick={dismissBackdrop} onKeyDown={handleDialogKey}
        onClose={() => {
          setDialogOpen(false);
          setActualSize(false);
          opener.current?.focus({ preventScroll: true });
        }}>
        <div className="dialog-top">
          <strong id="dialog-title">{title}</strong>
          <PhotoZoomButton lang={lang} actualSize={actualSize} controls="showroom-photo-viewport" onToggle={() => setActualSize(!actualSize)} />
          <button ref={close} type="button" className="dialog-close" aria-label={t("Close photo", "ปิดรูป")}
            onClick={() => dialog.current.close()}><Icon name="close" size={23} /></button>
        </div>
        {dialogOpen && <>
          <figure>
            <PhotoViewport id="showroom-photo-viewport" lang={lang} actualSize={actualSize}
              src={asset(photo.file)} alt={description} imageClassName="dialog-photo" />
            <figcaption className="dialog-description" aria-live="polite">{description}</figcaption>
          </figure>
          <Thumbnails lang={lang} images={study.images} selected={selected} onSelect={selectPhoto} inDialog />
        </>}
      </dialog>
    </>
  );
}
