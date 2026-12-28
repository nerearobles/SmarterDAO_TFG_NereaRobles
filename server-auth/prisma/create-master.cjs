require("dotenv").config({ quiet: true });
const { randomBytes } = require("node:crypto");
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcrypt");

const db = new PrismaClient();

async function createMaster() {
  const email = (process.argv[2] || "maestro@smarter.example")
    .trim()
    .toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    throw new Error("Correo no válido.");
  const password = randomBytes(18).toString("base64url");
  await db.user.create({
    data: {
      name: "Master",
      role: "master",
      email,
      passwordHash: await bcrypt.hash(password, 12),
    },
  });
  console.log("Smarter DAO · /login");
  console.log("Email:", email);
  console.log("Password:", password);
}

createMaster()
  .catch((error) => {
    console.error(
      error.code === "P2002"
        ? "El correo ya está registrado. La cuenta existente no se ha modificado."
        : error.message,
    );
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
