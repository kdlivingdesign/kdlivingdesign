"use client";

import { useLayoutEffect, useRef } from "react";
import { tr } from "../lib/site";
import styles from "./photo-zoom.module.css";

export function PhotoZoomButton({ lang, actualSize, onToggle, controls }) {
  const label = actualSize
    ? tr(lang, "Fit photo to viewer", "แสดงภาพพอดีกรอบ")
    : tr(lang, "View photo at actual size", "ดูภาพขนาดจริง");
  return (
    <button type="button" className={styles.toggle} data-photo-zoom="" aria-controls={controls}
      aria-label={label} title={label} onClick={onToggle}>
      {actualSize ? tr(lang, "Fit", "พอดีกรอบ") : "100%"}
    </button>
  );
}

export function PhotoViewport({ lang, id, actualSize, src, alt, imageClassName }) {
  const viewport = useRef(null);
  const drag = useRef(null);

  function centerImage() {
    const node = viewport.current;
    if (!node || !actualSize) return;
    node.scrollLeft = (node.scrollWidth - node.clientWidth) / 2;
    node.scrollTop = (node.scrollHeight - node.clientHeight) / 2;
  }

  useLayoutEffect(() => {
    if (!actualSize) return;
    centerImage();
    const observer = new ResizeObserver(centerImage);
    observer.observe(viewport.current);
    return () => observer.disconnect();
  }, [src, actualSize]);

  function startDrag(event) {
    if (!actualSize || event.pointerType !== "mouse" || event.button !== 0 || event.target.tagName !== "IMG") return;
    const node = event.currentTarget;
    if (node.scrollWidth <= node.clientWidth && node.scrollHeight <= node.clientHeight) return;
    event.preventDefault();
    node.focus({ preventScroll: true });
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, left: node.scrollLeft, top: node.scrollTop };
    node.setPointerCapture(event.pointerId);
  }

  function moveDrag(event) {
    const start = drag.current;
    if (start?.id !== event.pointerId) return;
    event.currentTarget.scrollLeft = start.left + start.x - event.clientX;
    event.currentTarget.scrollTop = start.top + start.y - event.clientY;
  }

  function panWithKeyboard(event) {
    if (!actualSize) return;
    const pane = event.currentTarget;
    const dx = { ArrowLeft: -1, ArrowRight: 1 }[event.key] || 0;
    const dy = { ArrowUp: -1, ArrowDown: 1 }[event.key] || 0;
    if (!(dx && pane.scrollWidth > pane.clientWidth) && !(dy && pane.scrollHeight > pane.clientHeight)) return;
    event.preventDefault();
    event.stopPropagation();
    pane.scrollLeft += dx * pane.clientWidth * .15;
    pane.scrollTop += dy * pane.clientHeight * .15;
  }

  return (
    <div id={id} ref={viewport} className={styles.viewport} data-photo-scale={actualSize ? "actual" : "fit"}
      role={actualSize ? "region" : undefined} tabIndex={actualSize ? 0 : undefined}
      aria-label={actualSize ? tr(lang, "Full-size photo. Use the arrow keys to pan.", "ภาพขนาดจริง ใช้ปุ่มลูกศรเพื่อเลื่อนดูภาพ") : undefined}
      onPointerDown={startDrag} onPointerMove={moveDrag} onLostPointerCapture={() => { drag.current = null; }}
      onKeyDown={panWithKeyboard}>
      <img className={imageClassName} src={src} alt={alt} draggable={false} onLoad={centerImage} />
    </div>
  );
}
