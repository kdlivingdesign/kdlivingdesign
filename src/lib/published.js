import { cache } from "react";
import { getRuntime } from "../../cms/server/local.mjs";
import { readPublishedItems } from "../../cms/server/content.mjs";
import { pageMetadata } from "./metadata.js";

import { retain } from "../../cms/server/maintenance.mjs";

export const published = cache(async (kind) => {
  const env = getRuntime();
  if (env !== null) await retain(env);
  return readPublishedItems(env, kind);
});
export const pageCopy = cache(async (id) => (await published("pages")).find((page) => page.id === id));
export async function publishedMetadata(lang, id, legacy = false) {
  const data = await pageCopy(id),
    base = pageMetadata(lang, id, undefined, legacy);
  if (!data) return base;
  const title = data.seoTitle[lang],
    description = data.seoDescription[lang];
  return {
    ...base,
    title,
    description,
    openGraph: { ...base.openGraph, title, description },
    twitter: { ...base.twitter, title, description },
  };
}
