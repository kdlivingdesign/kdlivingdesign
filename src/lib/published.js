import { cache } from "react";
import { getRuntime } from "../../cms/server/local.mjs";
import { readPublishedItems } from "../../cms/server/content.mjs";
import { pageMetadata } from "./metadata.js";
import { businessName } from "./seo.js";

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
  const title = data?.seoTitle[lang] ?? base.title;
  const description = data?.seoDescription[lang] ?? base.description;
  const socialTitle = title.includes(businessName) ? title : title + " · " + businessName;
  return {
    ...base,
    title: id === "home" ? { absolute: socialTitle } : title,
    description,
    openGraph: { ...base.openGraph, title: socialTitle, description },
    twitter: { ...base.twitter, title: socialTitle, description },
  };
}
