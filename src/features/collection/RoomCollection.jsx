import { notFound } from "next/navigation";
import { redirectLegacyRoom } from "./legacyRoom";
import { rooms } from "../../lib/products";
import { pageMetadata } from "../../lib/metadata";
import { published, pageCopy } from "../../lib/published";
import Collection from "./Collection";

const roomKeys = Object.keys(rooms).filter(key => key !== "all");
export function roomParams() {
  return roomKeys.map(key => ({ room: key.toLowerCase() }));
}

function roomKey(slug) {
  const key = roomKeys.find(value => value.toLowerCase() === slug);
  if (!key) notFound();
  return key;
}

export async function roomMetadata({ params }) {
  const { room, lang } = await params;
  return pageMetadata(lang || "th", "room", roomKey(room), lang === "th");
}

export default async function RoomCollection({ params, searchParams }) {
  const { room, lang } = await params;
  const key = roomKey(room);
  redirectLegacyRoom(lang || "th", await searchParams);
  return <Collection lang={lang || "th"} roomKey={key} products={await published("products")} copy={await pageCopy("products")} />;
}
