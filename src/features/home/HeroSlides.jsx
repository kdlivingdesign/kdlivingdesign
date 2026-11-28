"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./hero-slides.module.css";

const bannerImage = /^\/assets\/banners\/(?:living|dining|builtin|bedroom|reading)-1920\.webp$/;

function candidates(base, widths) {
  return widths.map(width => base + "-" + width + ".webp " + width + "w").join(", ");
}

export default function HeroSlides({ lang, slides }) {
  const [currentId, setCurrentId] = useState(slides[0]?.id);
  const [previousId, setPreviousId] = useState(null);
  const [target, setTarget] = useState(null);
  const [ready, setReady] = useState(null);
  const [visible, setVisible] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [feedback, setFeedback] = useState("");
  const [failed, setFailed] = useState(() => new Set());
  const [retryCounts, setRetryCounts] = useState({});
  const region = useRef(null);
  const pointer = useRef(null);
  const images = useRef(new Map());
  const dots = useRef(new Map());
  const count = slides.length;
  const index = Math.max(
    0,
    slides.findIndex((s) => s.id === currentId),
  );
  const active = slides[index];
  const incoming = slides.find((s) => s.id === target?.id);
  const rotating = count > 1 && visible && !hidden;
  const switching = Boolean(target?.show);
  const t = (en, th) => (lang === "th" ? th : en);

  useEffect(() => {
    if (!region.current) return;
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const motion = () => setReduced(media.matches);
    const visibility = () => setHidden(document.hidden);
    motion();
    visibility();
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), {
      threshold: 0.01,
    });
    observer.observe(region.current);
    media.addEventListener("change", motion);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", motion);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [count]);

  useEffect(() => {
    if (!rotating || switching) return;
    let next;
    for (let offset = 1; offset < count; offset++) {
      const candidate = slides[(index + offset) % count];
      if (!failed.has(candidate.image)) {
        next = candidate;
        break;
      }
    }
    if (!next) return;
    const duration = active.interval * 1000;
    // Keep the initial mobile request to one banner. Fetch only the upcoming
    // image, shortly before it is needed and only while this banner is visible.
    const preload = navigator.connection?.saveData
      ? null
      : window.setTimeout(
          () => {
            setTarget((prior) => (prior?.show ? prior : { id: next.id, show: false }));
          },
          Math.max(0, duration - 700),
        );
    const advance = window.setTimeout(
      () => setTarget({ id: next.id, show: true, auto: true }),
      duration,
    );
    return () => {
      clearTimeout(preload);
      clearTimeout(advance);
    };
  }, [rotating, switching, count, slides, index, active?.interval, failed]);

  useEffect(() => {
    if (!incoming) return;
    const image = images.current.get(incoming.id);
    if (!image) return;
    let cancelled = false;
    async function markReady() {
      try {
        await image.decode();
      } catch {
        if (!image.naturalWidth) return;
      }
      if (!cancelled) setReady(incoming.image);
    }
    if (image.complete && image.naturalWidth) markReady();
    else image.addEventListener("load", markReady, { once: true });
    return () => {
      cancelled = true;
      image.removeEventListener("load", markReady);
    };
  }, [incoming]);

  useEffect(() => {
    if (!incoming || !target?.show || ready !== incoming.image || (target.auto && !rotating)) return;
    const frame = requestAnimationFrame(() => {
      setPreviousId(active?.id);
      setCurrentId(incoming.id);
      setTarget(null);
      setReady(null);
      setFeedback("");
    });
    return () => cancelAnimationFrame(frame);
  }, [active?.id, incoming, target, ready, rotating]);

  useEffect(() => {
    if (!previousId) return;
    const timer = setTimeout(() => setPreviousId(null), reduced ? 0 : 560);
    return () => clearTimeout(timer);
  }, [previousId, reduced]);

  if (!active) return null;
  function select(i) {
    const slide = slides[(i + count) % count];
    setFeedback("");
    if (failed.has(slide.image)) {
      // Remount this picture even when retrying the banner already on screen.
      setRetryCounts((prior) => ({ ...prior, [slide.image]: (prior[slide.image] || 0) + 1 }));
      setFailed((prior) => {
        const next = new Set(prior);
        next.delete(slide.image);
        return next;
      });
    }
    setTarget(slide.id === active.id ? null : { id: slide.id, show: true, auto: false });
  }
  function failedImage(slide) {
    setFailed((prior) => new Set(prior).add(slide.image));
    if (target?.id !== slide.id && active.id !== slide.id) return;
    setTarget(null);
    setReady(null);
    setFeedback(
      count === 1 ? t("This photo could not load.", "โหลดภาพไม่ได้")
        : t("This photo could not load. Select it to try again.", "โหลดภาพไม่ได้ เลือกภาพเพื่อลองอีกครั้ง"),
    );
  }
  function release(event) {
    const origin = pointer.current;
    pointer.current = null;
    if (!origin || origin.id !== event.pointerId) return;
    const dx = event.clientX - origin.x;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(event.clientY - origin.y))
      select(index + (dx < 0 ? 1 : -1));
  }
  function keyboard(event) {
    if (count < 2 || event.altKey || event.metaKey || event.ctrlKey) return;
    const from = target?.show ? slides.findIndex((s) => s.id === target.id) : index;
    const to = { ArrowLeft: from - 1, ArrowRight: from + 1, Home: 0, End: count - 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    const next = (to + count) % count;
    select(next);
    if (event.target.closest("[data-slide-dot]"))
      dots.current.get(slides[next].id)?.focus({ preventScroll: true });
  }
  const layers = slides.filter(
    (s) => s.id === active.id || s.id === previousId || s.id === incoming?.id,
  );
  return (
    <section
      ref={region}
      className={styles.banner}
      aria-roledescription={t("carousel", "ภาพสไลด์")}
      aria-label={t("Furniture and built-in design ideas", "ไอเดียเฟอร์นิเจอร์และงานบิวท์อิน")}
      onKeyDown={keyboard}
    >
      <div
        className={styles.frame}
        onPointerDown={(e) => {
          if (count < 2 || !e.isPrimary || e.button !== 0) return;
          pointer.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerUp={release}
        onPointerCancel={() => {
          pointer.current = null;
        }}
        onLostPointerCapture={() => {
          pointer.current = null;
        }}
      >
        {layers.map((s) => {
          const isCurrent = s.id === active.id;
          const base = bannerImage.test(s.image) ? s.image.slice(0, -"-1920.webp".length) : null;
          return (
            <picture key={s.id + "/" + s.image + "/" + (retryCounts[s.image] || 0)}>
              {base && <source media="(max-width: 760px)" srcSet={candidates(base + "-mobile", [480, 960])} sizes="100vw" />}
              <img
                src={s.image}
                srcSet={base ? candidates(base, [640, 1280, 1920]) : undefined}
                sizes={base ? "100vw" : undefined}
                alt={s.alt[lang]}
                draggable="false"
                ref={(el) => {
                  if (el) images.current.set(s.id, el);
                  else images.current.delete(s.id);
                }}
                decoding="async"
                fetchPriority={isCurrent ? "high" : target?.show ? "auto" : "low"}
                data-layer={isCurrent ? "current" : s.id === previousId ? "previous" : "incoming"}
                aria-hidden={!isCurrent}
                onError={() => failedImage(s)}
              />
            </picture>
          );
        })}
      </div>
      {count > 1 && (
        <div
          className={styles.controls}
          role="group"
          aria-label={t("Slideshow controls", "ควบคุมภาพสไลด์")}
        >
          {slides.map((s, i) => (
            <button
              key={s.id}
              type="button"
              data-slide-dot=""
              aria-pressed={i === index}
              aria-label={t("Photo ", "ภาพที่ ") + (i + 1) + " / " + count + " · " + s.alt[lang]}
              onClick={() => select(i)}
              ref={(el) => {
                if (el) dots.current.set(s.id, el);
                else dots.current.delete(s.id);
              }}
            >
              <span />
            </button>
          ))}
        </div>
      )}
      {feedback && (
        <div className={styles.feedback}>
          <p role="status">{feedback}</p>
          {count === 1 && <button type="button" className="button outline" onClick={() => select(index)}>
            {t("Retry photo", "ลองโหลดภาพอีกครั้ง")}
          </button>}
        </div>
      )}
    </section>
  );
}
