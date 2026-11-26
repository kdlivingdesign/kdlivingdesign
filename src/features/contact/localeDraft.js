// Keep one explicit language-switch handoff in this tab, separate from other enquiries.
const key = "kd-enquiry-language-handoff";
let pending;

export function saveLocaleDraft(destination, state) {
  pending = { destination, state, expires: Date.now() + 60_000 };
  try { sessionStorage.setItem(key, JSON.stringify(pending)); } catch { /* Client navigation can use the in-memory handoff. */ }
}

export function takeLocaleDraft(destination) {
  let record = pending;
  try { record ??= JSON.parse(sessionStorage.getItem(key)); } catch { /* Storage can be unavailable. */ }
  if (!record || (record.expires > Date.now() && record.destination !== destination)) return;
  pending = undefined;
  try { sessionStorage.removeItem(key); } catch { /* The in-memory copy was cleared. */ }
  if (record.expires > Date.now() && record.destination === destination) return record.state;
}
