import { navigationStartEvent } from "./lib/navigation";

export function onRouterTransitionStart(url, type) {
  const destination = new URL(url, window.location.href);
  window.dispatchEvent(new CustomEvent(navigationStartEvent, { detail: {
    pathname: destination.pathname,
    startAtTop: destination.origin === window.location.origin && !destination.hash && (type === "push" || type === "replace"),
  } }));
}
