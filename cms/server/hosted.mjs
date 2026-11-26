import { env } from "cloudflare:workers";
export function getRuntime() {
  return env;
}
