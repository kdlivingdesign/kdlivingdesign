const storageKey = "kd-chat-enquiry";
const handoffEvent = "kd-chat-enquiry-ready";
let pending;

function readBrief(value) {
  if (!value || typeof value !== "object") return null;
  const brief = {};
  for (const field of ["room", "district", "dimensions", "budget", "details"]) {
    if (typeof value[field] !== "string") continue;
    const text = value[field].trim().slice(0, field === "details" ? 750 : 80);
    if (text) brief[field] = text;
  }
  return brief;
}

// Only an explicitly chosen enquiry travels across navigation. It is consumed
// once and never appears in the URL or the outgoing message without review.
export function stageEnquiry(href, question, project) {
  const destination = new URL(href, window.location.href);
  const brief = destination.searchParams.get("topic") === "built-in" ? readBrief(project) : null;
  if ((!question?.trim() && !brief) || destination.origin !== window.location.origin ||
      !/^\/(?:en\/)?contact\/$/.test(destination.pathname)) return;

  pending = {
    path: destination.pathname,
    search: destination.searchParams.toString(),
    question: question?.trim().slice(0, 500) || "",
    brief,
    expires: Date.now() + 60_000,
  };
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(pending));
  } catch { /* The in-memory copy works for client navigation with storage disabled. */ }
  window.dispatchEvent(new Event(handoffEvent));
}

export function listenForEnquiry(search, receive) {
  function consume() {
    let entry = pending;
    try {
      entry ??= JSON.parse(sessionStorage.getItem(storageKey));
    } catch { /* Storage may be disabled. */ }
    if (!entry) return;
    const brief = readBrief(entry.brief);
    const valid = (typeof entry.question === "string" || brief) && entry.expires > Date.now();
    if (valid && (window.location.pathname !== entry.path || entry.search !== search ||
        new URLSearchParams(window.location.search).toString() !== search)) return;
    pending = null;
    try { sessionStorage.removeItem(storageKey); } catch { /* No persisted copy. */ }
    if (valid) receive({question: typeof entry.question === "string" ? entry.question.slice(0, 500) : "", brief});
  }
  window.addEventListener(handoffEvent, consume);
  consume();
  return () => window.removeEventListener(handoffEvent, consume);
}
