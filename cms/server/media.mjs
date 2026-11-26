import { json, reject, storageUnavailable } from "./content.mjs";

const maximum = 8 * 1024 * 1024;
function imageFormat(b) {
  const ascii = (a, z) => String.fromCharCode(...b.subarray(a, z));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return ["jpg", "image/jpeg"];
  if (b[0] === 137 && ascii(1, 4) === "PNG" && b[4] === 13 && b[5] === 10 && b[6] === 26 && b[7] === 10)
    return ["png", "image/png"];
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return ["webp", "image/webp"];
  if (["GIF87a", "GIF89a"].includes(ascii(0, 6))) return ["gif", "image/gif"];
  reject("Choose a JPEG, PNG, WebP or GIF image.", 415);
}
export async function upload(request, env, user) {
  if (Number(request.headers.get("content-length")) > maximum)
    reject("Images must be 8 MB or smaller.", 413);
  let size = 0;
  const parts = [];
  const reader = request.body?.getReader();
  if (!reader) reject("Choose an image.");
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > maximum) {
      await reader.cancel();
      reject("Images must be 8 MB or smaller.", 413);
    }
    parts.push(value);
  }
  const bytes = new Uint8Array(await new Blob(parts).arrayBuffer());
  const [ext, mime] = imageFormat(bytes);
  const key = crypto.randomUUID() + "." + ext,
    url = "/cms-media/" + key;
  await env.BUCKET.put(key, bytes, { httpMetadata: { contentType: mime } });
  try {
    await env.DB.prepare("INSERT INTO cms_media(url,owner,size,mime,created_at) VALUES(?,?,?,?,?)")
      .bind(url, user.id, size, mime, Date.now())
      .run();
  } catch (error) {
    await env.BUCKET.delete(key);
    throw error;
  }
  return json({ url }, 201);
}
export async function mediaResponse(env, url, request) {
  if (env === null) return storageUnavailable();
  const info = await env.DB.prepare("SELECT mime,size,state,owner FROM cms_media WHERE url=?")
    .bind(url)
    .first();
  if (!info || info.state === "removing") reject("Image not found.", 404);
  const active =
    info.state === "saved" &&
    (await env.DB.prepare(
      "SELECT 1 AS present FROM cms_records r,json_tree(r.data) j WHERE r.deleted_at IS NULL AND j.type='text' AND j.value=? LIMIT 1",
    )
      .bind(url)
      .first());
  if (!active) {
    const { requireUser } = await import("./identity.mjs");
    const user = await requireUser(request, env);
    if (info.state === "staged" && user.id !== info.owner) reject("Image not found.", 404);
    if (
      info.state === "saved" &&
      user.role === "Operator" &&
      user.id !== info.owner &&
      user.photo !== url
    )
      reject("Image not found.", 404);
  }
  const key = url.slice(11);
  const headers = new Headers({
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": active ? "public, no-cache" : "private, no-store",
  });
  if (active) {
    // Uploads get a unique key. Check publication on each reuse, even for a matching tag.
    const tag = '"' + key + '"';
    headers.set("ETag", tag);
    const validators = request.headers.get("If-None-Match");
    if (validators && ["GET", "HEAD"].includes(request.method) &&
        validators.split(",").some(value => value.trim() === "*" || value.trim().replace(/^W\//, "") === tag)) {
      return new Response(null, { status: 304, headers });
    }
  }
  const file = await env.BUCKET.get(key);
  if (!file) reject("Image not found.", 404);
  headers.set("Content-Type", info.mime);
  headers.set("Content-Length", String(info.size));
  return new Response(file.body, { headers });
}
export async function cleanupUpload(env, user, url) {
  if (!/^\/cms-media\/[a-f0-9-]+\.(?:webp|jpg|png|gif)$/.test(url)) reject("Invalid media address.");
  const result = await env.DB.prepare(
    "UPDATE cms_media SET state='removing' WHERE url=? AND owner=? AND state IN ('staged','removing') AND NOT EXISTS (SELECT 1 FROM cms_users WHERE photo=?) AND NOT EXISTS (SELECT 1 FROM cms_records,json_tree(data) j WHERE j.type='text' AND j.value=?)",
  )
    .bind(url, user.id, url, url)
    .run();
  if (!result.meta.changes) reject("This image is saved, in use, or unavailable.", 409);
  await env.BUCKET.delete(url.slice(11));
  await env.DB.prepare("DELETE FROM cms_media WHERE url=? AND state='removing'").bind(url).run();
  return json({ ok: true });
}
