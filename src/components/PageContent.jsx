"use client";

import { useEffect, useState } from "react";
import { asset, tr } from "../lib/site";
import { navigationStartEvent, normalizePathname } from "../lib/navigation";
import styles from "./page-loading.module.css";

export default function PageContent({ path, lang, children }) {
  const [loadingFrom, setLoadingFrom] = useState(null);
  const loading = loadingFrom === path;
  const message = tr(lang, "Loading page…", "กำลังโหลดหน้าเว็บ…");

  useEffect(() => {
    let revealTimer;
    let releaseTimer;

    function cancelTimers() {
      window.clearTimeout(revealTimer);
      window.clearTimeout(releaseTimer);
    }

    function reset() {
      cancelTimers();
      setLoadingFrom(null);
    }

    function start(event) {
      reset();
      if (normalizePathname(event.detail.pathname) === normalizePathname(path)) return;
      revealTimer = window.setTimeout(() => setLoadingFrom(path), 180);
      // Restore access to the current page if a navigation never commits.
      releaseTimer = window.setTimeout(reset, 12000);
    }

    reset();
    window.addEventListener(navigationStartEvent, start);
    window.addEventListener("pageshow", reset);
    return () => {
      cancelTimers();
      window.removeEventListener(navigationStartEvent, start);
      window.removeEventListener("pageshow", reset);
    };
  }, [path]);

  return (
    <>
      <p className={styles.announcement} role="status">{loading ? message : ""}</p>
      {loading && <PageLoading message={message} />}
      <div className={styles.content} hidden={loading}>{children}</div>
    </>
  );
}

function PageLoading({ message }) {
  return (
    <div className={styles.stage} data-page-loading="" aria-hidden="true">
      <div className={styles.identity}>
        <div className={styles.mark} aria-hidden="true">
          <img src={asset("kd-monogram-144.png")} srcSet={asset("kd-monogram-144.png") + " 2x, " + asset("kd-monogram-216.webp") + " 3x"} width="72" height="72" alt="" />
        </div>
        <div className={styles.brand} lang="en">
          <strong>KD Living</strong>
          <span>Design</span>
        </div>
        <div className={styles.track} aria-hidden="true"><span /></div>
        <p className={styles.status}>{message}</p>
      </div>
    </div>
  );
}
