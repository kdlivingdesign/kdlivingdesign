"use client";

import Link from "@/components/StorefrontLink";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Icon from "../../components/Icon";
import { useLocationSuffix } from "../../components/QueryState";
import { asset, tr } from "../../lib/site";
import { contactChannels, consultationLink, lineContactDetails } from "../contact/channels";
import { navigationStartEvent } from "../../lib/navigation";
import { stageEnquiry } from "./handoff";
import { readChat, saveChat } from "./session";
import styles from "./chat.module.css";

export default function ShowroomChat({ lang, route, channels, products, studyIds, builtInPhotos }) {
  const suffix = useLocationSuffix();
  const productId = route.match(/^\/products\/([^/]+)\/?$/)?.[1];
  const variant = new URLSearchParams(suffix.split("#")[0]).get("variant");
  const contacts = contactChannels(lang, channels);
  if (!contacts.length) return null;
  return <ChatSession lang={lang} route={route + suffix} productId={productId} variant={variant} products={products} contacts={contacts} studyIds={studyIds} builtInPhotos={builtInPhotos}/>;
}

function ChatSession({ lang, route, productId, variant, products, contacts, studyIds, builtInPhotos }) {
  const t = (en, th) => tr(lang, en, th);
  const [phase, setPhase] = useState("idle");
  const [turns, setTurns] = useState([]);
  const [draft, setDraft] = useState("");
  const panelRef = useRef(null);
  const trigger = useRef(null);
  const [launcherReady, setLauncherReady] = useState(false);
  const closeButton = useRef(null);
  const log = useRef(null);
  const lastTurn = useRef(null);
  const busy = useRef(false);
  const focusReply = useRef(false);
  const restoreFocus = useRef(false);
  const generation = useRef(0);
  const welcome = useRef(null);
  const focusWelcome = useRef(false);
  const open = phase === "open";
  const pending = turns.length > 0 && !turns[turns.length - 1].reply;
  const title = t("Showroom assistant", "ผู้ช่วยโชว์รูม");
  const line = contacts.find(item => item.type === "line");
  const samePageLineId = line?.url.endsWith("#showroom-line") && /^\/contact\/?(?:[?#]|$)/.test(route);
  const lineDestination = samePageLineId ? "#showroom-line" : line?.url;
  const lineInfo = lineContactDetails(line);
  const lineLabel = lineInfo.direct ? t("Chat on LINE", "แชตทาง LINE")
    : lineInfo.link ? t("Open LINE", "เปิด LINE") : t("View LINE ID", "ดู LINE ID");
  const lineContent = <><Icon name="line" size={22} /><span>{lineLabel}</span></>;
  const starters = [
    ...(productId ? [{ icon: "ruler", label: t("What size is it?", "รุ่นนี้ขนาดเท่าไร?") }] : []),
    { icon: "sofa", label: t("Find furniture", "หาเฟอร์นิเจอร์") },
    { icon: "layers", label: t("Plan built-ins", "ปรึกษางานบิวท์อิน") },
    { icon: "pin", label: t("Contact the showroom", "ติดต่อโชว์รูม") },
  ];

  useEffect(() => {
    setLauncherReady(true);
    let timer;
    function dismiss() {
      setPhase(old => old === "open" ? "closed" : old);
    }
    function transit(event) {
      if (event.detail.pathname === window.location.pathname) return;
      dismiss();
      setLauncherReady(false);
      clearTimeout(timer);
      timer = setTimeout(() => setLauncherReady(true), 12000);
    }
    function checkDialog() {
      if (document.querySelector('dialog[open]:not(#showroom-chat), .menu-toggle[aria-expanded="true"]')) dismiss();
    }
    const observer = new MutationObserver(checkDialog);
    observer.observe(document.body, {childList:true, subtree:true, attributes:true, attributeFilter:["open","aria-expanded"]});
    window.addEventListener(navigationStartEvent, transit);
    return () => { clearTimeout(timer); observer.disconnect(); window.removeEventListener(navigationStartEvent, transit); };
  }, [route]);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (open) {
      panel.showModal();
      closeButton.current.focus({ preventScroll: true });
      return () => panel.close();
    }
    if (restoreFocus.current) {
      restoreFocus.current = false;
      trigger.current?.focus({ preventScroll: true });
    }
  }, [open]);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!open || !viewport) return;
    const panel = panelRef.current;
    function fitViewport() {
      // A phone keyboard can shrink the visual viewport without resizing the page.
      if (viewport.scale !== 1) return;
      const covered = Math.max(0, window.innerHeight - viewport.offsetTop - viewport.height);
      panel.style.setProperty("--chat-covered", covered + "px");
      panel.style.setProperty("--chat-height", viewport.height + "px");
    }
    fitViewport();
    viewport.addEventListener("resize", fitViewport);
    viewport.addEventListener("scroll", fitViewport);
    return () => {
      viewport.removeEventListener("resize", fitViewport);
      viewport.removeEventListener("scroll", fitViewport);
      panel.style.removeProperty("--chat-covered");
      panel.style.removeProperty("--chat-height");
    };
  }, [open]);

  useLayoutEffect(() => {
    if (open && focusWelcome.current && !turns.length) {
      focusWelcome.current = false;
      welcome.current?.focus({ preventScroll: true });
    }
    if (!open || !lastTurn.current) return;
    const area = log.current;
    const exchange = lastTurn.current;
    area.scrollTop = Math.min(area.scrollHeight - area.clientHeight, exchange.offsetTop);
    if (focusReply.current && !pending) {
      focusReply.current = false;
      if (panelRef.current.contains(document.activeElement)) {
        exchange.focus({ preventScroll: true });
      }
    }
  }, [turns, open, pending]);

  async function resolveTurns(entries) {
    const version = ++generation.current;
    busy.current = true;
    let engine;
    try { engine = await import("./conversation"); } catch { /* Offer retry in the conversation. */ }
    if (version !== generation.current) return;
    let previousReply;
    const resolved = entries.map(entry => {
      try {
        if (engine) {
          const before = entry.continues && previousReply ? previousReply.context : entry.before;
          const resolvedTurn = engine.answerTurn(lang, { ...entry, before }, {products, contacts, studyIds, builtInPhotos});
          previousReply = resolvedTurn.reply;
          return resolvedTurn;
        }
      } catch { /* Keep other turns usable if one answer cannot be restored. */ }
      previousReply = null;
      return { ...entry, reply: {
        text: t("The answer didn’t load. Try again or contact the showroom.", "โหลดคำตอบไม่ได้ ลองอีกครั้งหรือติดต่อโชว์รูม"),
        links: [
          { label: t("Try again", "ลองอีกครั้ง"), question: entry.question, retry: true },
          { label: t("Contact the showroom", "ติดต่อโชว์รูม"), ...consultationLink(lang, contacts, {topic:"general"}) },
        ],
        context: entry.before,
      }};
    });
    busy.current = false;
    setTurns(previous => [...previous.slice(0, previous.length - entries.length), ...resolved]);
  }

  function openChat() {
    if (phase === "idle") {
      const saved = readChat();
      setDraft(saved.draft);
      if (saved.history.length) {
        setTurns(saved.history);
        resolveTurns(saved.history);
      }
    }
    setPhase("open");
  }

  function startOver() {
    generation.current++;
    busy.current = false;
    focusReply.current = false;
    focusWelcome.current = true;
    saveChat([], "");
    setTurns([]);
    setDraft("");
  }

  function ask(raw, typed = false, carryQuestion = typed, origin, retry = false) {
    const question = raw.trim();
    if (!question || busy.current) return;
    const last = turns.at(-1);
    const scope = productId ? productId + "/" + (variant || "") : "";
    const usePage = !origin && productId && last?.scope !== scope;
    const before = retry ? origin.before : usePage ? { productId, variant, fromProductPage: true }
      : (origin || last)?.reply?.context || {};
    const continues = !usePage && !retry && (!origin || origin === last);
    const entry = { question, carryQuestion, before, scope, continues, lang };
    focusReply.current = !typed;
    if (!typed) log.current.focus({ preventScroll: true });
    if (typed) setDraft("");
    const saved = saveChat([...readChat().history, entry], typed ? "" : draft);
    setTurns(previous => [...previous, entry].slice(-saved.history.length));
    resolveTurns([entry]);
  }

  function follow(event, link, turn) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    if (link.draft && link.brief) stageEnquiry(link.href, "", link.brief);
    else if (link.draft && turn?.carryQuestion) stageEnquiry(link.href, turn.question);
    const current = window.location.pathname + window.location.search + window.location.hash;
    closeChat((!link.href.startsWith("/") && !link.href.startsWith("#")) || link.href === current);
  }

  function closeChat(returnFocus = true) {
    restoreFocus.current = returnFocus;
    focusReply.current = false;
    setPhase("closed");
  }

  return <>
    <button ref={trigger} type="button" id="showroom-chat-launcher" className={styles.launcher}
      aria-label={t("Open showroom chat", "เปิดแชตโชว์รูม")}
      aria-haspopup="dialog" aria-controls="showroom-chat" aria-expanded={open}
      hidden={open || !launcherReady} onClick={openChat}>
      <Icon name="message" size={26} />
    </button>
    <dialog ref={panelRef} id="showroom-chat" className={styles.panel}
      aria-labelledby="showroom-chat-title" hidden={!open}
      onCancel={event => { event.preventDefault(); closeChat(); }}
      onClick={event => {
        if (event.target !== event.currentTarget) return;
        const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
        if (event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom) closeChat();
      }}>
      {phase !== "idle" && <>
        <header className={styles.header}>
          <img className={styles.mark} src={asset("kd-monogram-144.png")} alt="" width="44" height="44" />
          <div className={styles.identity}>
            <h2 id="showroom-chat-title" lang="en">KD Living Design</h2>
            <p className={styles.subtitle}>{t("Automated chat", "แชตอัตโนมัติ")}</p>
          </div>
          <div className={styles.actions}>
            {(turns.length > 0 || draft) && <button type="button" className={styles.reset} onClick={startOver}>{t("New chat", "เริ่มใหม่")}</button>}
            <button ref={closeButton} type="button" className={styles.close} aria-label={t("Close chat", "ปิดแชต")}
              onClick={() => closeChat()}><Icon name="close" size={20} /></button>
          </div>
        </header>
        <div className={styles.body} ref={log} tabIndex={-1}>
          {turns.length === 0 && <div className={styles.welcome}>
            <h3 ref={welcome} tabIndex={-1}>{t("How can I help?", "อยากสอบถามเรื่องอะไร?")}</h3>
            <p>{t("Type a question or choose a topic.", "พิมพ์คำถามหรือเลือกหัวข้อด้านล่าง")}</p>
            <div className={styles.topics}>
              {starters.map(topic => <button key={topic.icon} type="button" onClick={() => ask(topic.label)}>
                <Icon name={topic.icon} size={20} /><span>{topic.label}</span>
              </button>)}
            </div>
          </div>}
          <div role="log" aria-label={t("Conversation", "บทสนทนา")} aria-live="polite" aria-relevant="additions text">
            {turns.map((turn, i) => <div key={i} className={styles.exchange}
              ref={i === turns.length - 1 ? lastTurn : undefined} tabIndex={-1}>
              <p className={styles.question}><span className={styles.sr}>{t("You", "คุณ")} · </span><span lang={turn.lang}>{turn.question}</span></p>
              <div className={turn.reply?.answerInCard ? styles.cardAnswer : styles.answer}><span className={styles.sr}>{title} · </span>
                {!turn.reply?.answerInCard && <p>{turn.reply?.text ?? t("Finding an answer…", "กำลังหาคำตอบ…")}</p>}
                {turn.reply?.cards?.length > 0 && <div className={styles.matches}>
                  {turn.reply.cards.map(card => <Link key={card.href} href={card.href} prefetch={false}
                    className={styles.product} onClick={event => follow(event, card, turn)}>
                    <img src={card.image} width="72" height="72" loading="lazy" alt="" />
                    <span><strong>{card.type && card.type + " "}<span lang="en">{card.name}</span></strong>
                      {card.detail && <span>{card.detail}</span>}
                      <span>{[card.label, card.price].filter(Boolean).join(" · ")}</span>
                      <span className={styles.view}>{t("View product", "ดูสินค้า")}</span>
                    </span>
                  </Link>)}
                </div>}
                {turn.reply?.designs?.length > 0 && <div className={styles.matches}>
                  {turn.reply.designs.map(design => <Link key={design.href} href={design.href} prefetch={false}
                    className={styles.product} onClick={event => follow(event, design, turn)}>
                    <img src={design.image} width="72" height="54" loading="lazy" alt="" />
                    <span><strong>{design.name}</strong><span className={styles.view}>{t("View design", "ดูแบบนี้")}</span></span>
                  </Link>)}
                </div>}
                {turn.reply?.links?.length > 0 && <div className={styles.links}>
                  {turn.reply.links.map(link => {
                    if (link.question) return <button key={link.label} type="button" disabled={pending}
                      onClick={() => ask(link.question, false, Boolean(link.retry && turn.carryQuestion), turn, link.retry)}>{link.label}</button>;
                    if (link.href.startsWith("/")) return <Link key={link.href} href={link.href} prefetch={false}
                      onClick={event => follow(event, link, turn)}>{link.label}</Link>;
                    return <a key={link.href} href={link.href} onClick={event => follow(event, link, turn)}>{link.label}</a>;
                  })}
                </div>}
              </div>
            </div>)}
          </div>
        </div>
        {lineDestination && <div className={styles.contactBar}>
          {!lineDestination.startsWith("/") && !samePageLineId
            ? <a className={styles.lineLink} href={lineDestination} target="_blank" rel="noopener noreferrer">{lineContent}</a>
            : <Link className={styles.lineLink} href={lineDestination} prefetch={false}
                onClick={event => follow(event, { href: lineDestination })}>{lineContent}</Link>}
        </div>}
        <form className={styles.composer} onSubmit={event => { event.preventDefault(); ask(draft, true); }}>
          <label className={styles.sr} htmlFor="showroom-chat-input">{t("Your question", "คำถามของคุณ")}</label>
          <input id="showroom-chat-input" type="text" value={draft} maxLength={500} autoComplete="off" enterKeyHint="send"
            placeholder={t("Ask a question…", "พิมพ์คำถาม…")} onChange={event => {
              const value = event.target.value;
              setDraft(value);
              saveChat(readChat().history, value);
            }}
            onKeyDown={event => {
              if (event.key === "Enter" && (event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229)) event.preventDefault();
            }} />
          <button type="submit" disabled={!draft.trim() || pending}>{t("Send", "ส่ง")}</button>
        </form>
      </>}
    </dialog>
  </>;
}
