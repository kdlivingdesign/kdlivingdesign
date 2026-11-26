const officialId = process.env.NEXT_PUBLIC_LINE_OFFICIAL_ID?.trim();
const friendLink = process.env.NEXT_PUBLIC_LINE_FRIEND_URL?.trim();

if (officialId && !/^@[^@\s/?#]+$/u.test(officialId)) {
  throw new Error("NEXT_PUBLIC_LINE_OFFICIAL_ID must be the account ID from LINE Official Account Manager, including @.");
}
if (friendLink) {
  const url = new URL(friendLink);
  if (url.protocol !== "https:" || !["line.me", "lin.ee"].includes(url.hostname) || url.username || url.password || url.port) {
    throw new Error("NEXT_PUBLIC_LINE_FRIEND_URL must be an HTTPS friend link from LINE.");
  }
}

export const lineId = officialId || "kdtech2025";
export const directChat = officialId ? "https://line.me/R/oaMessage/" + encodeURIComponent(officialId) : "";
export const friendUrl = friendLink;
