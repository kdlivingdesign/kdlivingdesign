import { redirect } from "next/navigation";
import { href } from "../../lib/site";
import { rooms } from "../../lib/products";

export function redirectLegacyRoom(lang, query) {
  const requested = Array.isArray(query?.room) ? query.room[0] : query?.room;
  const room = Object.keys(rooms).find(key => key.toLowerCase() === requested?.toLowerCase());
  if (!room) return;
  const destination = room === "all" ? href(lang, "products") : href(lang, "room", { room });
  const rest = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (key === "room") continue;
    for (const item of Array.isArray(value) ? value : [value]) rest.append(key, item);
  }
  redirect(rest.size ? destination + "?" + rest.toString() : destination);
}
