import { env } from "cloudflare:workers";
export function usesBundledCatalog() {
  return false;
}
export function getRuntime() {
  return env;
}
