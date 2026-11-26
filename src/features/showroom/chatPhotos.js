import { asset, href, tr } from "../../lib/site.js";
import { studies } from "./studies.js";

// Published galleries can retain or rearrange photos from the original showroom collection.
const galleryFiles = new Set([
  ...Object.values(studies).flatMap(study => study.images.map(photo => photo.file)),
  "films/builtin-cover.jpg", "films/showroom-cream-living.jpg", "room-living-sectional.jpg",
  "room-living-window.jpg", "room-living-sofa.jpg", "showroom-media-consoles.jpg",
  "showroom-consultation.jpg", "room-dining.jpg", "room-bedroom-study.jpg",
  "room-bedroom-beds.jpg", "room-bedroom-partition.jpg", "showroom-waterfall.jpg", "room-vanities.jpg",
]);

function previewImage(file) {
  const assetFile = file.replace(/^\/assets\//, "");
  if (assetFile === "films/builtin-tv-wall-restored.webp") return asset("previews/films/builtin-tv-wall-restored-rail-384.webp");
  if (galleryFiles.has(assetFile)) return asset("previews/" + assetFile.replace(/\.(webp|jpg)$/, "") + "-384.webp");
  return asset(file);
}

export function builtInChatPhotos(lang, projects) {
  const study = projects.find(project => project.id === "builtin");
  if (!study) return [];
  return study.images.map((photo, index) => {
    const photoNumber = photo.photoNumber ?? index + 1;
    return {
      id: photo.id || "builtin-" + photoNumber,
      name: tr(lang, ...photo.title),
      description: tr(lang, ...photo.description),
      image: previewImage(photo.file),
      href: href(lang, "projects", { study: study.id, photo: photoNumber }) + "#selected-design",
      photoNumber,
    };
  });
}
