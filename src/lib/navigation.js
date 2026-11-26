export const navigationStartEvent = "kd-navigation-start";

export function normalizePathname(path) {
  return path.replace(/\/$/, "") || "/";
}
