import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { ProfilePhotoError, validateAvatarUrl } from "../src/api/lib/profilePhoto.js";

const require = createRequire(import.meta.url);
const { loadCurrentModule } = require("./load-current-api.cjs");
const png =
  "data:image/png;base64," +
  readFileSync(new URL("./fixtures/profile-photo.png", import.meta.url)).toString(
    "base64",
  );

function response() {
  return {
    statusCode: 200,
    status(value) {
      this.statusCode = value;
      return this;
    },
    json(value) {
      this.body = value;
      return this;
    },
  };
}

test("la foto admite PNG y JPEG y permite quitarla", () => {
  assert.equal(validateAvatarUrl(png), png);
  const jpeg =
    "data:image/jpeg;base64," +
    readFileSync(new URL("./fixtures/profile-photo.jpg", import.meta.url)).toString(
      "base64",
    );
  assert.equal(validateAvatarUrl(jpeg), jpeg);
  assert.equal(validateAvatarUrl(null), null);
  assert.equal(validateAvatarUrl(""), null);
});

test("rechaza PDF, SVG, enlaces externos y contenido que no coincide con el tipo", () => {
  for (const value of [
    "data:application/pdf;base64,JVBERi0=",
    "data:image/svg+xml;base64,PHN2Zy8+",
    "https://example.com/photo.png",
    "data:image/png;base64,SG9sYQ==",
    png.replace("image/png", "image/jpeg"),
    123,
    {},
  ]) {
    assert.throws(() => validateAvatarUrl(value), ProfilePhotoError);
  }
});

test("rechaza base64 incompleto o no canónico", () => {
  for (const value of [
    "data:image/png;base64,AA",
    "data:image/png;base64,AB==",
    "data:image/png;base64,***",
  ])
    assert.throws(() => validateAvatarUrl(value), ProfilePhotoError);
});

test("el límite corresponde a 2 MB de imagen, no al tamaño del base64", () => {
  const valid = Buffer.alloc(2 * 1024 * 1024);
  Buffer.from(png.split(",")[1], "base64").copy(valid);
  const value = "data:image/png;base64," + valid.toString("base64");
  assert.equal(validateAvatarUrl(value), value);
  const oversized =
    "data:image/png;base64," +
    Buffer.concat([valid, Buffer.from([0])]).toString("base64");
  assert.throws(() => validateAvatarUrl(oversized), /2 MB/);
});

test("guardar, consultar y quitar la foto solo modifica al usuario autenticado", async () => {
  const records = new Map([
    [1, { id: 1, name: "Cliente", role: "client", avatarUrl: null }],
    [2, { id: 2, name: "Otra cuenta", role: "client", avatarUrl: null }],
  ]);
  globalThis.profilePhotoTestPrisma = {
    user: {
      findUnique: async ({ where }) => ({ ...records.get(where.id) }),
      update: async ({ where, data }) => {
        const row = { ...records.get(where.id), ...data };
        records.set(where.id, row);
        return { ...row };
      },
    },
    projectRating: { findMany: async () => [] },
  };
  try {
    const { default: controller } = await loadCurrentModule(
      "controllers/profile.js",
      "profilePhotoTestPrisma",
    );
    const user = { id: 1, role: "client" };
    const saved = response();
    await controller.update({ user, body: { avatarUrl: png, id: 2 } }, saved);
    assert.equal(saved.statusCode, 200);
    assert.equal(saved.body.profile.avatarUrl, png);
    assert.equal(records.get(2).avatarUrl, null);

    const reloaded = response();
    await controller.show({ user }, reloaded);
    assert.equal(reloaded.body.profile.avatarUrl, png);

    const invalid = response();
    await controller.update(
      { user, body: { avatarUrl: "data:image/png;base64,SG9sYQ==" } },
      invalid,
    );
    assert.equal(invalid.statusCode, 400);
    assert.equal(records.get(1).avatarUrl, png);

    const removed = response();
    await controller.update({ user, body: { avatarUrl: null } }, removed);
    assert.equal(removed.body.profile.avatarUrl, null);

    const unauthenticated = response();
    await controller.update({ body: { avatarUrl: png } }, unauthenticated);
    assert.equal(unauthenticated.statusCode, 401);
  } finally {
    delete globalThis.profilePhotoTestPrisma;
  }
});

test("el registro del desarrollador conserva la foto y valida antes de crear la cuenta", async () => {
  let created = null;
  globalThis.registrationPhotoTestPrisma = {
    user: {
      findUnique: async () => null,
      create: async ({ data }) => {
        created = { id: 1, ...data };
        return created;
      },
    },
  };
  const previousSecret = process.env.JWT_SECRET;
  process.env.JWT_SECRET = "profile-photo-test-only";
  try {
    const { default: controller } = await loadCurrentModule(
      "controllers/auth.js",
      "registrationPhotoTestPrisma",
    );
    const body = {
      name: "Developer",
      email: "photo@example.invalid",
      password: "TestProfile123!",
      role: "dev",
      profile: { avatarUrl: png },
    };
    const saved = response();
    await controller.register({ body }, saved);
    assert.equal(saved.statusCode, 201);
    assert.equal(created.avatarUrl, png);

    created = null;
    const invalid = response();
    await controller.register(
      {
        body: {
          ...body,
          profile: { avatarUrl: "data:application/pdf;base64,JVBERi0=" },
        },
      },
      invalid,
    );
    assert.equal(invalid.statusCode, 400);
    assert.equal(created, null);
  } finally {
    delete globalThis.registrationPhotoTestPrisma;
    if (previousSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = previousSecret;
  }
});
