import { handleIdentity, requireUser } from "./identity.mjs";
import {
  kinds,
  readSection,
  storageUnavailable,
  saveSection,
  contentTrash,
  trashAction,
  body,
  reject,
  json,
} from "./content.mjs";
import { upload, cleanupUpload, mediaResponse } from "./media.mjs";
import { usage } from "./usage.mjs";

import { retain } from "./maintenance.mjs";

export async function adminApi(request, env, parts) {
  try {
    if (
      !["GET", "HEAD"].includes(request.method) &&
      request.headers.get("origin") !== new URL(request.url).origin
    )
      reject("Invalid request origin.", 403);
    if (env === null) return storageUnavailable();
    if (parts[0] === "public-media") return await mediaResponse(env, "/cms-media/" + parts[1], request);
    const identity = await handleIdentity(request, env, parts);
    if (identity) return identity;
    const user = await requireUser(request, env),
      method = request.method,
      kind = parts[1];
    await retain(env);
    if (parts[0] === "content") {
      if (method === "GET") return json(await readSection(env, kind));
      if (method === "PUT") return json(await saveSection(env, kind, await body(request), user));
    }
    if (parts[0] === "media") {
      if (method === "POST") return await upload(request, env, user);
      if (method === "DELETE")
        return await cleanupUpload(env, user, new URL(request.url).searchParams.get("url"));
    }
    if (parts[0] === "usage") return await usage(request, env, parts, user);
    if (parts[0] === "dashboard" && method === "GET") {
      const counts = Object.fromEntries(
        await Promise.all(
          kinds.map(async (kind) => [kind, (await readSection(env, kind)).items.length]),
        ),
      );
      const recent =
        user.role === "Operator"
          ? []
          : (await env.DB.prepare("SELECT * FROM cms_logs ORDER BY at DESC LIMIT 8").all()).results;
      return json({ counts, recent });
    }
    if (parts[0] === "logs" && method === "GET") {
      if (user.role === "Operator") reject("Permission denied.", 403);
      const before = Number(new URL(request.url).searchParams.get("before")) || Date.now() + 1;
      const { results } = await env.DB.prepare(
        "SELECT * FROM cms_logs WHERE at<? ORDER BY at DESC LIMIT 250",
      )
        .bind(before)
        .all();
      return json({ items: results });
    }
    if (parts[0] === "trash") {
      if (method === "GET") {
        let users = [];
        if (user.role !== "Operator") {
          const response = await handleIdentity(request, env, ["users", "trash"]);
          if (response?.ok) {
            const data = await response.json();
            users = (data.users ?? []).map((person) => ({
              ...person,
              kind: "users",
              title: person.displayName || person.username,
            }));
          }
        }
        return json({
          items: [...(await contentTrash(env)), ...users].sort((a, b) => b.deletedAt - a.deletedAt),
        });
      }
      if (method === "POST") {
        if (kind === "users") {
          const purge = parts[3] === "purge";
          if (!purge && parts[3] !== "restore") reject("Unknown action.", 404);
          const forwarded = new Request(request.url, {
            method: purge ? "DELETE" : "POST",
            headers: request.headers,
            body: JSON.stringify(await body(request)),
          });
          return await handleIdentity(forwarded, env, [
            "users",
            parts[2],
            purge ? "permanent" : "restore",
          ]);
        }
        return json(await trashAction(env, kind, parts[2], parts[3], user));
      }
    }
    return json({ error: "Endpoint not found." }, 404);
  } catch (error) {
    if (error instanceof Response) return error;
    console.error("CMS request failed", error.name, String(error.message).slice(0, 180));
    return json({ error: "The request could not be completed. Please try again." }, 500);
  }
}
