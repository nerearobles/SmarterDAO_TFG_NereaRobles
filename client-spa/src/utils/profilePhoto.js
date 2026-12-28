export const MAX_PROFILE_PHOTO_BYTES = 2 * 1024 * 1024;

export function validateProfilePhotoFile(file) {
  if (!["image/jpeg", "image/png"].includes(file.type)) {
    return "Choose a JPG or PNG image.";
  }
  if (!file.size) return "The selected image is empty.";
  if (file.size > MAX_PROFILE_PHOTO_BYTES) {
    return "The profile photo must not exceed 2 MB.";
  }
  return "";
}

export function readProfilePhoto(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("The image could not be read. Try again."));
    reader.readAsDataURL(file);
  });
}
