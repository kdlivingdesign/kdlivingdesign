"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const changeEvent = "kd-location-change";
const snapshot = () => window.location.search + window.location.hash;
const serverSnapshot = () => "";
const subscribeOnce = () => () => {};
const clientReady = () => true;
const serverReady = () => false;
export function useInteractionReady() {
  return useSyncExternalStore(subscribeOnce, clientReady, serverReady);
}
function subscribe(listener) {
  const events = [changeEvent, "popstate", "hashchange", "pageshow"];
  events.forEach(event => window.addEventListener(event, listener));
  return () => events.forEach(event => window.removeEventListener(event, listener));
}
export function useLocationSuffix() {
  return useSyncExternalStore(subscribe, snapshot, serverSnapshot);
}
export function useQuery() {
  const suffix = useLocationSuffix();
  return useMemo(() => new URLSearchParams(suffix.split("#")[0]), [suffix]);
}
export function setQuery(values, { replace = true } = {}) {
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries(values)) {
    if (value == null) url.searchParams.delete(key);
    else url.searchParams.set(key, value);
  }
  if (url.href === window.location.href) return;
  window.history[replace ? "replaceState" : "pushState"](null, "", url);
  window.dispatchEvent(new Event(changeEvent));
}

// Link navigations can change a search parameter without remounting its page.
export function NavigationObserver() {
  const path = usePathname();
  const search = useSearchParams();
  useEffect(() => { window.dispatchEvent(new Event(changeEvent)); }, [path, search]);
  return null;
}
