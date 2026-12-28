const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const MAX_DATA_URL_LENGTH = Math.ceil(MAX_PHOTO_BYTES / 3) * 4 + 32;

export class ProfilePhotoError extends Error {}

export function validateAvatarUrl(value) {
  if (value === null || value === "") return null;
  if (typeof value !== "string") {
    throw new ProfilePhotoError("La foto de perfil debe ser una imagen JPG o PNG");
  }
  if (value.length > MAX_DATA_URL_LENGTH) {
    throw new ProfilePhotoError("La foto de perfil no puede superar 2 MB");
  }

  // The existing avatarUrl field stores a data URL, so photos survive reloads
  // without a separate file server or changes to the database schema.
  const match = /^data:(image\/(?:jpeg|png));base64,([A-Za-z0-9+/]+={0,2})$/.exec(
    value,
  );
  if (!match) throw new ProfilePhotoError("Selecciona una imagen JPG o PNG válida");

  const [, type, encoded] = match;
  const bytes = Buffer.from(encoded, "base64");
  if (!bytes.length || bytes.toString("base64") !== encoded) {
    throw new ProfilePhotoError("La imagen de perfil está dañada");
  }
  if (bytes.length > MAX_PHOTO_BYTES) {
    throw new ProfilePhotoError("La foto de perfil no puede superar 2 MB");
  }

  const png =
    bytes.length >= 24 &&
    bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a" &&
    bytes.subarray(12, 16).toString("ascii") === "IHDR";
  const jpeg =
    bytes.length >= 4 &&
    bytes.subarray(0, 3).toString("hex") === "ffd8ff" &&
    bytes.subarray(-2).toString("hex") === "ffd9";
  if (!(type === "image/png" ? png : jpeg)) {
    throw new ProfilePhotoError(
      "El contenido de la foto no corresponde a una imagen JPG o PNG válida",
    );
  }
  return value;
}
