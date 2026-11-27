"use client";

import { useCallback, useEffect, useState } from "react";
import ContentEditor from "../editor/ContentEditor";
import SignIn from "./SignIn";
import Users from "./Users";
import { Dashboard, Logs, Trash, Usage } from "./Reports";
import { api, Avatar, Busy, Dialog, Failure, Mark, words } from "./shared";
import { cmsPath, sections } from "./sections";

const groups = [
  ["dashboard"],
  ["products", "projects", "slides", "pages", "settings"],
  ["users", "usage", "logs", "trash"],
];

export default function Workspace({ section }) {
  const [lang, setLang] = useState("th");
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [drawer, setDrawer] = useState(false);
  const [error, setError] = useState(null);
  const t = words(lang);
  const storageUnavailable = error?.status === 503 && error.code === "CMS_STORAGE_UNAVAILABLE";
  const errorMessage = storageUnavailable
    ? t(
        "เว็บไซต์นี้แสดงแค็ตตาล็อกที่มาพร้อมกับตัวเว็บไซต์ หากต้องการแก้ไขเนื้อหา ให้เปิด CMS บนเซิร์ฟเวอร์ที่เก็บฐานข้อมูลและไฟล์อัปโหลด",
        "This deployment serves the bundled catalog. To edit content, open the CMS on the host that stores the database and uploads.",
      )
    : error?.message;
  const current = sections[section] || sections.dashboard;
  const allowed = !current.restricted || user?.role === "Dev" || user?.role === "Admin";

  const identify = useCallback(async () => {
    try {
      const result = await api("me");
      setError(null);
      setUser(result.user);
    } catch (e) {
      if (e.status === 401) {
        setError(null);
        setUser(null);
      } else setError(e);
    } finally {
      setChecking(false);
    }
  }, []);
  useEffect(() => {
    try {
      if (localStorage.getItem("kd-cms-language") === "en") setLang("en");
    } catch {}
    identify();
    const expire = () => {
      setUser(null);
      setDrawer(false);
    };
    function revealed() {
      if (!document.hidden) identify();
    }
    document.addEventListener("visibilitychange", revealed);
    window.addEventListener("kd-cms-session-expired", expire);
    window.addEventListener("pageshow", revealed);
    return () => {
      document.removeEventListener("visibilitychange", revealed);
      window.removeEventListener("kd-cms-session-expired", expire);
      window.removeEventListener("pageshow", revealed);
    };
  }, [identify]);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const switchLang = () => {
    const next = lang === "th" ? "en" : "th";
    setLang(next);
    try {
      localStorage.setItem("kd-cms-language", next);
    } catch {}
  };
  async function logout() {
    if (
      document.querySelector('[data-cms-dirty="true"]') &&
      !window.confirm(
        t("ทิ้งการแก้ไขที่ยังไม่ได้บันทึกและออกจากระบบหรือไม่", "Discard unsaved changes and sign out?"),
      )
    )
      return;
    try {
      await api("auth/logout", "POST", {});
      setDrawer(false);
      setUser(null);
    } catch (e) {
      setError(e);
      setDrawer(false);
    }
  }
  return (
    <div className="cms-workspace" lang={lang}>
      <a className="skip" href="#cms-main">
        {t("ข้ามไปที่เนื้อหา", "Skip to content")}
      </a>
      <header className="cms-top">
        <div className="cms-top-inner">
          {user && (
            <button
              className="cms-icon-btn cms-menu-btn"
              type="button"
              onClick={() => setDrawer(true)}
              aria-label={t("เปิดเมนู", "Open navigation")}
              aria-expanded={drawer}
              aria-haspopup="dialog"
            >
              <Mark name="menu" />
            </button>
          )}
          <a className="cms-brand" href="/cms/">
            <img src="/assets/kd-monogram-144.png" width="39" height="39" alt="" />
            <span>KD Living Design</span>
          </a>
          <span className="cms-top-separator" aria-hidden="true" />
          <span className="cms-workspace-label">{t("จัดการเว็บไซต์", "Content studio")}</span>
          <div className="cms-top-end">
            <button
              type="button"
              className="cms-lang"
              onClick={switchLang}
              aria-label={t("Switch to English", "เปลี่ยนเป็นภาษาไทย")}
            >
              <Mark name="globe" />
              <span>{lang.toUpperCase()}</span>
            </button>
            {user && (
              <button
                type="button"
                className="cms-profile"
                onClick={() => setDrawer(true)}
                aria-label={t("เมนูบัญชี", "Account menu")}
              >
                <Avatar user={user} />
              </button>
            )}
          </div>
        </div>
      </header>
      {user && drawer && (
        <Dialog
          drawer
          title={t("จัดการเว็บไซต์", "Content studio")}
          onClose={() => setDrawer(false)}
          lang={lang}
        >
          <nav aria-label={t("เมนูจัดการเว็บไซต์", "Workspace navigation")} className="cms-navigation">
            {groups.map((group, i) => (
              <div key={i}>
                {group
                  .filter((k) => !sections[k].restricted || user.role !== "Operator")
                  .map((k) => (
                    <a href={cmsPath(k)} key={k} aria-current={k === section ? "page" : undefined}>
                      <Mark name={sections[k].icon} />
                      {sections[k][lang]}
                    </a>
                  ))}
              </div>
            ))}
          </nav>
          <div className="cms-account">
            <Avatar user={user} />
            <span>
              <strong>{user.displayName || user.username}</strong>
              <small>{user.role}</small>
            </span>
            <button
              type="button"
              className="cms-icon-btn"
              onClick={logout}
              aria-label={t("ออกจากระบบ", "Sign out")}
            >
              <Mark name="logout" />
            </button>
          </div>
        </Dialog>
      )}
      {checking ? (
        <main id="cms-main" className="cms-container">
          <Busy lang={lang} />
        </main>
      ) : !user ? (
        error ? (
          <main id="cms-main" className="cms-container">
            {storageUnavailable && (
              <div className="cms-page-head">
                <h1>{t("เว็บไซต์นี้แสดงเนื้อหาแบบอ่านอย่างเดียว", "This site is read-only")}</h1>
              </div>
            )}
            <Failure message={errorMessage} retry={identify} lang={lang} />
          </main>
        ) : (
          <SignIn lang={lang} onLogin={setUser} />
        )
      ) : (
        <main id="cms-main" className="cms-container" key={user.id}>
          <div className="cms-page-head">
            <h1>{current[lang]}</h1>
            <a
              className="cms-visit"
              href={lang === "th" ? "/" : "/en/"}
              target="_blank"
              rel="noreferrer"
              aria-label={t("ดูเว็บไซต์", "View website")}
              title={t("ดูเว็บไซต์", "View website")}
            >
              <Mark name="globe" />
              <span>{t("ดูเว็บไซต์", "View website")}</span>
            </a>
          </div>
          <Failure message={errorMessage} retry={identify} lang={lang} />
          {!allowed ? (
            <p>
              {t("บัญชีนี้ไม่มีสิทธิ์เปิดหน้านี้", "Your account cannot access this page.")}{" "}
              <a className="cms-link" href="/cms/">
                {sections.dashboard[lang]}
              </a>
            </p>
          ) : section === "dashboard" ? (
            <Dashboard lang={lang} user={user} />
          ) : section === "users" ? (
            <Users lang={lang} user={user} onSessionChange={identify} />
          ) : section === "usage" ? (
            <Usage lang={lang} />
          ) : section === "logs" ? (
            <Logs lang={lang} />
          ) : section === "trash" ? (
            <Trash lang={lang} user={user} />
          ) : (
            <ContentEditor section={section} lang={lang} user={user} />
          )}
        </main>
      )}
    </div>
  );
}
