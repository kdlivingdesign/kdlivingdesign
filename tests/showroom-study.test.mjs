import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import { builtInChatPhotos } from "../src/features/showroom/chatPhotos.js";
import { getStudyPhoto, studies } from "../src/features/showroom/studies.js";

test("the gallery opens in the requested room order and every image has a shareable selection", () => {
  assert.deepEqual(Object.keys(studies), ["builtin", "bedroom", "living", "dining"]);
  assert.deepEqual(Object.values(studies).map(room => room.images.length), [30, 18, 16, 14]);
  for (const [room, { images }] of Object.entries(studies)) {
    for (const [index, image] of images.entries()) assert.equal(getStudyPhoto(room, image.photoNumber).index, index);
  }
});

test("moved gallery photos keep their old links and resolve to their new room", () => {
  for (const [oldRoom, oldNumber, room, number, file, index] of [
    ["builtin", 2, "living", 5, "rooms/living/07.webp", 6],
    ["builtin", 3, "bedroom", 5, "rooms/bedroom/06.webp", 5],
    ["dining", 2, "builtin", 4, "rooms/builtin/11.webp", 10],
  ]) {
    const earlier = getStudyPhoto(oldRoom, oldNumber);
    assert.deepEqual(earlier, getStudyPhoto(room, number));
    assert.equal(earlier.studyId, room);
    assert.equal(earlier.photo.file, file);
    assert.equal(earlier.index, index);
  }
});

test("chat projects the published Built-ins in order with localized captions and usable preview images", () => {
  const projects = Object.entries(studies).map(([id, study]) => ({ ...study, id }));
  const [first] = studies.builtin.images;
  const custom = { ...first, id: undefined, file: "/cms-media/test-upload.webp", photoNumber: 95,
    title: ["Custom cabinet", "ตู้ตามสั่ง"], description: ["Open shelves", "ชั้นเปิด"] };
  const older = { ...custom, file: "films/builtin-tv-wall-restored.webp", photoNumber: 23 };
  const customAsset = { ...custom, file: "rooms/builtin/99.webp", photoNumber: 98 };
  for (const lang of ["th", "en"]) {
    const photos = builtInChatPhotos(lang, projects);
    assert.equal(photos.length, 30);
    for (const [index, photo] of photos.entries()) {
      const published = studies.builtin.images[index];
      assert.deepEqual([photo.name, photo.description], [published.title, published.description].map(pair => pair[lang === "th" ? 1 : 0]));
      assert.equal(photo.photoNumber, published.photoNumber);
      assert.equal(photo.href, (lang === "en" ? "/en" : "") + "/projects/?study=builtin&photo=" + published.photoNumber + "#selected-design");
      assert.equal(getStudyPhoto("builtin", photo.photoNumber).photo.id, photo.id);
      assert.match(photo.image, /-384\.webp$/);
      assert.ok(existsSync(new URL("../public" + photo.image, import.meta.url)));
    }
    const beforePhotoNumbers = { ...custom, file: "/assets/showroom-consultation.jpg", photoNumber: undefined };
    const edited = builtInChatPhotos(lang, [{ id: "dining", images: [first] },
      { id: "builtin", images: [beforePhotoNumbers, custom, older, customAsset] }]);
    assert.deepEqual(edited.map(photo => [photo.id, photo.image]), [
      ["builtin-1", "/assets/previews/showroom-consultation-384.webp"], ["builtin-95", custom.file],
      ["builtin-23", "/assets/previews/films/builtin-tv-wall-restored-rail-384.webp"],
      ["builtin-98", "/assets/rooms/builtin/99.webp"],
    ]);
    assert.deepEqual(builtInChatPhotos(lang, projects.filter(project => project.id !== "builtin")), []);
    assert.deepEqual(builtInChatPhotos(lang, [{ id:"builtin", images:[] }]), []);
  }
});
