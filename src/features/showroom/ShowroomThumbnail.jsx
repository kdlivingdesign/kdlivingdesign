import { asset } from "../../lib/site";

export function mainPhotoProps(file) {
  const src = asset(file);
  if (!/^rooms\/[\w-]+\/\d+\.webp$/.test(file)) return { src };
  const base = asset("previews/" + file.slice(0, -5));
  return {
    src,
    srcSet: `${base}-384.webp 384w, ${base}-768.webp 768w, ${base}-1152.webp 1152w, ${src} 1536w`,
    sizes: "(max-width: 760px) 92vw, 60vw",
    width: 1536, height: 1024,
  };
}

export default function ShowroomThumbnail({ photo, compact = false, wide = false }) {
  if (photo.file.startsWith("/")) return <img src={photo.file} loading="lazy" decoding="async" alt="" style={{objectPosition:photo.position}} />;
  const railThumbnail = photo.railThumbnail;
  const base = asset("previews/" + (railThumbnail?.file ?? photo.file.replace(/\.(jpg|webp)$/, "")));
  const widths = !compact && railThumbnail ? railThumbnail.widths : [160, 384, 768];
  const fallbackWidth = compact ? 160 : railThumbnail ? widths[0] : 384;
  const sizes = compact ? "4rem" : wide ? "(max-width: 760px) 88vw, 30vw" : "(max-width: 760px) 9rem, 15vw";

  return <img
    src={`${base}-${fallbackWidth}.webp`}
    srcSet={widths.map(width => `${base}-${width}.webp ${width}w`).join(", ")}
    sizes={`auto, ${sizes}`}
    loading="lazy" decoding="async" alt=""
    style={{ objectPosition: photo.position }}
  />;
}
