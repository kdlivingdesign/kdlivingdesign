"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Icon from "../../../components/Icon";

const customIcons = {
  users: (
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20v-2a6 6 0 0 1 12 0v2m1-15a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5" />
    </>
  ),
  trash: (
    <>
      <path d="M3 7h18M9 7V4h6v3M6 7l1 14h10l1-14M10 11v6m4-6v6" />
    </>
  ),
  usage: (
    <>
      <path d="M3 3v18h18M7 17v-4m5 4V7m5 10v-7" />
    </>
  ),
  logout: (
    <>
      <path d="M10 4H4v16h6m3-13 5 5-5 5m-5-5h10" />
    </>
  ),
  eye: (
    <>
      <path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12Z" />
      <circle cx="12" cy="12" r="2.4" />
    </>
  ),
  hide: (
    <>
      <path d="m3 3 18 18M5.5 8.5C3.3 10.3 2 12 2 12s4 6 10 6c2 0 3.5-.4 5-1.2m-7.5-10.5L12 6c6 0 10 6 10 6s-.9 1.5-2.7 3.1" />
    </>
  ),
};

export function Mark({ name }) {
  return customIcons[name] ? (
    <svg
      className="cms-symbol"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {customIcons[name]}
    </svg>
  ) : (
    <Icon name={name} />
  );
}

export const words = (lang) => (th, en) => (lang === "th" ? th : en);

export async function api(path, method = "GET", body) {
  const options = {
    method,
    credentials: "same-origin",
    cache: "no-store",
    headers: { Accept: "application/json" },
  };
  if (body !== undefined) {
    options.body = JSON.stringify(body);
    options.headers["Content-Type"] = "application/json";
  }
  const [resource, query] = path.split("?");
  const endpoint = "/api/cms/" + resource.replace(/\/$/, "") + "/" + (query ? "?" + query : "");
  const response = await fetch(endpoint, options);
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    const error = new Error(data?.error || "The CMS could not be reached. Try again.");
    error.status = response.status;
    error.code = data?.code;
    if (response.status === 401 && !["me", "auth/challenge", "auth/login"].includes(path))
      window.dispatchEvent(new Event("kd-cms-session-expired"));
    throw error;
  }
  return data;
}

export function useResource(path) {
  const [state, setState] = useState({ data: null, error: "", busy: true });
  const requestId = useRef(0);
  const reload = useCallback(async () => {
    const id = ++requestId.current;
    setState((s) => ({ ...s, error: "", busy: true }));
    try {
      const data = await api(path);
      if (id === requestId.current) setState({ data, error: "", busy: false });
    } catch (e) {
      if (id === requestId.current) setState((s) => ({ ...s, error: e.message, busy: false }));
    }
  }, [path]);
  useEffect(() => {
    reload();
    return () => {
      requestId.current++;
    };
  }, [reload]);
  return { ...state, reload };
}

export function Busy({ lang }) {
  return (
    <p className="cms-busy" role="status">
      <span aria-hidden="true" />
      {words(lang)("กำลังโหลด…", "Loading…")}
    </p>
  );
}

export function Failure({ message, retry, lang }) {
  if (!message) return null;
  return (
    <div className="cms-error" role="alert">
      {message}
      {retry && (
        <button className="cms-link" type="button" onClick={retry}>
          {words(lang)("ลองอีกครั้ง", "Try again")}
        </button>
      )}
    </div>
  );
}

export function stamp(value, lang) {
  if (value === null || value === undefined || value === "") return "—";
  const date = new Date(value);
  return Number.isNaN(date.valueOf())
    ? "—"
    : new Intl.DateTimeFormat(lang === "th" ? "th-TH" : "en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

export function Dialog({ title, children, onClose, lang, drawer = false, locked = false }) {
  const ref = useRef(null);
  const closeTimer = useRef(null);
  const titleId = useId();
  function requestClose() {
    if (locked || closeTimer.current) return;
    if (drawer && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      ref.current.dataset.exit = "true";
      closeTimer.current = setTimeout(onClose, 150);
    } else onClose();
  }
  useEffect(() => {
    const dialog = ref.current;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      clearTimeout(closeTimer.current);
      dialog.close();
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus?.({ preventScroll: true });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={drawer ? "cms-dialog cms-drawer" : "cms-dialog"}
      onCancel={(event) => {
        event.preventDefault();
        requestClose();
      }}
      onClick={(event) => {
        if (event.target !== ref.current || locked) return;
        const rect = ref.current.getBoundingClientRect();
        if (
          event.clientX < rect.left ||
          event.clientX > rect.right ||
          event.clientY < rect.top ||
          event.clientY > rect.bottom
        )
          requestClose();
      }}
    >
      <div className="cms-dialog-head">
        <h2 id={titleId}>{title}</h2>
        <button
          autoFocus={drawer}
          type="button"
          className="cms-icon-btn"
          aria-label={words(lang)("ปิด", "Close")}
          onClick={requestClose}
          disabled={locked}
        >
          <Mark name="close" />
        </button>
      </div>
      {children}
    </dialog>
  );
}

export function PasswordField({ lang, label, ...props }) {
  const [visible, setVisible] = useState(false);
  const id = useId();
  const t = words(lang);
  return (
    <div className="cms-field">
      <label htmlFor={id}>{label || t("รหัสผ่าน", "Password")}</label>
      <div className="cms-password">
        <input {...props} id={id} type={visible ? "text" : "password"} />
        <button
          className="cms-icon-btn"
          type="button"
          aria-label={visible ? t("ซ่อนรหัสผ่าน", "Hide password") : t("แสดงรหัสผ่าน", "Show password")}
          aria-pressed={visible}
          onClick={() => setVisible(!visible)}
        >
          <Mark name={visible ? "hide" : "eye"} />
        </button>
      </div>
    </div>
  );
}

export function Avatar({ user }) {
  return user.photo ? (
    <img className="cms-avatar" src={user.photo} alt="" width="46" height="46" />
  ) : (
    <span aria-hidden="true" className="cms-avatar">
      {(user.displayName || user.username || "KD").slice(0, 1).toLocaleUpperCase()}
    </span>
  );
}
