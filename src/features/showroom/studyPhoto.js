// Resolve gallery and enquiry links shared before the photos moved.
const movedPhotos = {
  builtin: { 2: ["living", 5], 3: ["bedroom", 5] },
  dining: { 2: ["builtin", 4] },
};

export function getStudyPhoto(requestedStudy, requestedPhoto, collection) {
  if (!Object.hasOwn(collection, requestedStudy) || !Number.isInteger(requestedPhoto) || requestedPhoto < 1) return null;
  const moved = movedPhotos[requestedStudy]?.[requestedPhoto];
  const [studyId, photoNumber] = moved ?? [requestedStudy, requestedPhoto];
  const study = collection[studyId];
  if (!study) return null;
  const index = study.images.findIndex((photo, index) => (photo.photoNumber ?? index + 1) === photoNumber);
  return index === -1 ? null : { studyId, study, photoNumber, photo: study.images[index], index };
}
