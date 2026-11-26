import { getRuntime } from "@cms/runtime";
import { adminApi } from "../../../../../cms/server/api.mjs";
export const dynamic = "force-dynamic";
async function dispatch(request, { params }) {
  // Next dev canonicalizes loopback to localhost even when the browser used
  // 127.0.0.1. Keep exact origin checks, allowing only equivalent loopback hosts.
  const url = new URL(request.url);
  const host = request.headers.get("host");
  if (
    ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) &&
    /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/.test(host || "")
  ) {
    const visible = new URL(url.protocol + "//" + host);
    if (visible.port === url.port && visible.host !== url.host) {
      url.host = visible.host;
      request = new Request(url, request);
    }
  }
  return adminApi(request, getRuntime(), (await params).parts);
}
export { dispatch as GET, dispatch as POST, dispatch as PUT, dispatch as DELETE, dispatch as PATCH };
