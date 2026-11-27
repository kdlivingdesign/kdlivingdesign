"use client";

import Link from "@/components/StorefrontLink";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useLayoutEffect, useRef, useState } from "react";
import { navigationStartEvent, normalizePathname } from "../lib/navigation";
import { asset, href, pageNames, tr } from "../lib/site";
import { contactChannels } from "../features/contact/channels";
import Icon from "./Icon";
import PageContent from "./PageContent";
import ShowroomChat from "../features/chat/ShowroomChat";
import { NavigationObserver, useLocationSuffix } from "./QueryState";

function MainNavLink({ href, openAtTop, onNavigate, ...props }) {
  return <Link {...props} href={href} scroll={false} onNavigate={() => {
    onNavigate?.();
    openAtTop(href);
  }} />;
}

function Brand({ lang, openAtTop }) {
  return <MainNavLink className="brand" href={href(lang, "home")} openAtTop={openAtTop}
    aria-label={`KD Living Design — ${tr(lang, ...pageNames.home)}`}>
    <img src={asset("kd-monogram-144.png")} width="43" height="41" alt="" />
  </MainNavLink>;
}

function NavItems({ lang, active, pages, openAtTop, onNavigate }) {
  return pages.map(page => {
    const current = active === page ? "page" : page === "products" && active === "product" ? "location" : undefined;
    return <MainNavLink key={page} className={current ? "selected" : undefined} aria-current={current}
      href={href(lang, page)} openAtTop={openAtTop} onNavigate={onNavigate}>{tr(lang, ...pageNames[page])}</MainNavLink>;
  });
}

function Header({ lang, active, route, openAtTop }) {
  const [open, setOpen] = useState(false);
  const header = useRef(null);
  const drawer = useRef(null);
  const suffix = useLocationSuffix();
  const t = (en, th) => tr(lang, en, th);
  const other = lang === "th" ? "en" : "th";
  const languageLink = (other === "en" ? "/en" : "") + route + suffix;
  useEffect(() => {
    const element = header.current;
    const measure = () => document.documentElement.style.setProperty("--header-height", element.getBoundingClientRect().height + "px");
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!open) return;
    const mobile = matchMedia("(max-width:1020px)");
    function closeOnDesktop() {
      if (!mobile.matches) drawer.current?.close();
    }
    closeOnDesktop();
    mobile.addEventListener("change", closeOnDesktop);
    return () => mobile.removeEventListener("change", closeOnDesktop);
  }, [open]);

  function openDrawer(event) {
    event.currentTarget.focus({ preventScroll: true });
    drawer.current.showModal();
    setOpen(true);
  }
  function closeDrawer() {
    drawer.current.close();
  }

  const languageControl = <>
    <Icon name="globe" size={16} /><span lang={other}>{other === "en" ? "English" : "ภาษาไทย"}</span>
  </>;
  const languageProps = { className: "lang-switch", href: languageLink, hrefLang: other };

  return <>
    <a className="skip" href="#main">{t("Skip to content", "ข้ามไปยังเนื้อหา")}</a>
    <header className="topbar" ref={header}>
      <div className="top-inner"><Brand lang={lang} openAtTop={openAtTop} />
        <nav className="desktop-nav" aria-label={t("Main menu", "เมนูหลัก")}>
          <NavItems lang={lang} active={active} pages={["home","about","products","projects"]} openAtTop={openAtTop} />
        </nav>
        <div className="nav-end">
          <Link {...languageProps}>{languageControl}</Link>
          <MainNavLink className="button nav-contact" href={href(lang,"contact")} openAtTop={openAtTop}
            aria-current={active === "contact" ? "page" : undefined}>
            <Icon name="message" size={17}/>{t(...pageNames.contact)}
          </MainNavLink>
          <button type="button" className="menu-toggle" aria-expanded={open} aria-controls="mobile-menu"
            aria-haspopup="dialog" aria-label={t("Open menu","เปิดเมนู")} onClick={openDrawer}>
            <span className="menu-bar"/><span className="menu-bar"/>
          </button>
        </div>
      </div>
      <dialog id="mobile-menu" className="mobile-menu" ref={drawer} aria-labelledby="mobile-menu-title"
        onClose={() => setOpen(false)} onClick={event => {
          if (event.target !== event.currentTarget) return;
          const bounds = event.currentTarget.getBoundingClientRect();
          if (event.clientX < bounds.left || event.clientX >= bounds.right ||
              event.clientY < bounds.top || event.clientY >= bounds.bottom) closeDrawer();
        }}>
        <div className="drawer-heading">
          <h2 id="mobile-menu-title">{t("Menu", "เมนู")}</h2>
          <button type="button" className="drawer-close" aria-label={t("Close menu","ปิดเมนู")} onClick={closeDrawer}>
            <Icon name="close" />
          </button>
        </div>
        <nav className="drawer-links" aria-labelledby="mobile-menu-title">
          <NavItems lang={lang} active={active} pages={["home","about","products","projects","contact"]}
            openAtTop={openAtTop} onNavigate={closeDrawer} />
        </nav>
        <div className="drawer-language">
          <Link {...languageProps} onNavigate={closeDrawer}>{languageControl}</Link>
        </div>
      </dialog>
    </header>
  </>;
}

export default function SiteShell({ lang, children, channels, products, studyIds, builtInPhotos }) {
  const path = usePathname() || "/";
  const navDestination = useRef(null);
  const main = useRef(null);
  const normalizedPath = normalizePathname(path);
  const route = path.replace(/^\/(en|th)(?=\/|$)/, "") || "/";
  const segments = route.split("/").filter(Boolean);
  const active = segments[0] === "products" && segments[1] ? "product" : segments[0] || "home";
  const contacts = contactChannels(lang, channels);

  useLayoutEffect(() => {
    function recordDestination({ detail }) {
      const target = normalizePathname(detail.pathname);
      navDestination.current = detail.startAtTop && target !== normalizedPath ? target : null;
    }
    window.addEventListener(navigationStartEvent, recordDestination);
    return () => window.removeEventListener(navigationStartEvent, recordDestination);
  }, [normalizedPath]);

  useLayoutEffect(() => {
    if (navDestination.current === normalizedPath) {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      main.current?.focus({ preventScroll: true });
    }
    navDestination.current = null;
  }, [normalizedPath]);

  function openAtTop(destination) {
    const target = normalizePathname(destination);
    navDestination.current = target === normalizedPath ? null : target;
    if (target === normalizedPath) window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }

  return <>
    <Suspense fallback={null}><NavigationObserver /></Suspense>
    <Header key={path} lang={lang} route={route} active={active} openAtTop={openAtTop} />
    <main id="main" ref={main} tabIndex={-1}><PageContent path={path} lang={lang}>{children}</PageContent></main>
    <footer className="footer"><div className="footer-brand"><Brand lang={lang} openAtTop={openAtTop}/><p>{tr(lang,"Furniture and built-ins for Northern Thailand and Isan. Browse online and ask about delivery.","เฟอร์นิเจอร์และบิวท์อินสำหรับภาคเหนือและอีสาน เลือกดูออนไลน์และสอบถามการจัดส่งได้")}</p></div>
      <nav aria-label={tr(lang,"Footer menu","เมนูท้ายหน้า")}>
        <NavItems lang={lang} active={active} pages={["about","products","projects","delivery","contact"]} openAtTop={openAtTop} />
      </nav>
      {!!contacts.length && <div className="footer-contact">{contacts.slice(0, 3).map(item =>
        <a key={item.id} href={item.url}><Icon name={item.icon} size={16}/><span>{item.type === "phone" ? item.detail || item.label : item.label}</span></a>
      )}</div>}
    </footer>
    <ShowroomChat key={lang} lang={lang} route={route} channels={channels} products={products} studyIds={studyIds} builtInPhotos={builtInPhotos} />
  </>;
}
