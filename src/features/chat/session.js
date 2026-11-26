const storageKey = "kd-showroom-chat-v1";
const maxTurns = 80;
let activeSession;

export function readChat() {
  if (activeSession) return activeSession;
  let stored;
  try {
    stored = JSON.parse(window.sessionStorage.getItem(storageKey));
  } catch { /* The conversation can still run in memory. */ }
  const history = Array.isArray(stored?.history) ? stored.history.slice(-maxTurns).filter(entry =>
    typeof entry?.question === "string" && entry.question.trim() && entry.question.length <= 500
    && entry.before && typeof entry.before === "object" && !Array.isArray(entry.before)
  ) : [];
  activeSession = { history, draft: typeof stored?.draft === "string" ? stored.draft.slice(0, 500) : "" };
  return activeSession;
}

export function saveChat(history, draft) {
  // Save inputs only. Rebuild answers, prices and links for the current language.
  activeSession = { history: history.slice(-maxTurns), draft };
  try {
    if (!history.length && !draft) window.sessionStorage.removeItem(storageKey);
    else window.sessionStorage.setItem(storageKey, JSON.stringify(activeSession));
  } catch { /* Keep in-tab navigation working when browser storage is unavailable. */ }
  return activeSession;
}
