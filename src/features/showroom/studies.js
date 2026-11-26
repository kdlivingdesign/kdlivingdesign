import builtin from "./rooms/builtin.json" with { type: "json" };
import bedroom from "./rooms/bedroom.json" with { type: "json" };
import living from "./rooms/living.json" with { type: "json" };
import dining from "./rooms/dining.json" with { type: "json" };
import { getStudyPhoto as resolvePhoto } from "./studyPhoto.js";

function gallery(room, icon, label, title, photos) {
  return {
    icon, label, title,
    images: photos.map(({ id, photoNumber, label, caption }, index) => ({
      id, photoNumber,
      file: "rooms/" + room + "/" + String(index + 1).padStart(2, "0") + ".webp",
      title: label, description: caption, position: "50% 50%",
    })),
  };
}

export const studies = {
  builtin: gallery("builtin", "layers", ["Built-ins", "งานบิวท์อิน"], ["Built-ins", "งานบิวท์อิน"], builtin),
  bedroom: gallery("bedroom", "bed", ["Bedroom", "ห้องนอน"], ["Bedrooms", "ห้องนอน"], bedroom),
  living: gallery("living", "sofa", ["Living", "ห้องนั่งเล่น"], ["Living rooms", "ห้องนั่งเล่น"], living),
  dining: gallery("dining", "dining", ["Dining", "ห้องอาหาร"], ["Dining rooms", "ห้องอาหาร"], dining),
};

export function getStudyPhoto(room, number, collection = studies) {
  return resolvePhoto(room, number, collection);
}
