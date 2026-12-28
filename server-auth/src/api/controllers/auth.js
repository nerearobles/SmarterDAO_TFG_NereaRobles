import bcrypt from "bcrypt";
import prisma from "../lib/prisma.js";
import { generateToken } from "../lib/jwt.js";
import { ProfilePhotoError, validateAvatarUrl } from "../lib/profilePhoto.js";

const register = async (req, res) => {
  try {
    const { name, email, password, role, profile } = req.body || {};

    if (typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ message: "El nombre es obligatorio" });
    }

    if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({ message: "El email es obligatorio" });
    }

    if (
      typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        message:
          "La contraseña debe tener al menos 8 caracteres y como máximo 72 bytes",
      });
    }

    const normalizedRole = role === undefined ? "client" : role;
    if (!["client", "dev"].includes(normalizedRole)) {
      return res.status(400).json({ message: "Tipo de cuenta inválido" });
    }

    const profileData = {};
    if (profile !== undefined) {
      if (
        normalizedRole !== "dev" ||
        !profile ||
        typeof profile !== "object" ||
        Array.isArray(profile)
      ) {
        return res.status(400).json({ message: "Perfil de desarrollador inválido" });
      }
      if (Object.hasOwn(profile, "canConsult")) {
        if (typeof profile.canConsult !== "boolean")
          return res.status(400).json({ message: "canConsult debe ser booleano" });
        profileData.canConsult = profile.canConsult;
      }
      if (Object.hasOwn(profile, "avatarUrl")) {
        profileData.avatarUrl = validateAvatarUrl(profile.avatarUrl);
      }
      const fields = [
        "githubUsername",
        "portfolioUrl",
        "bio",
        "background",
        "developerRole",
        "skills",
        "location",
        "availability",
      ];
      for (const field of fields) {
        if (!Object.hasOwn(profile, field)) continue;
        if (typeof profile[field] !== "string") {
          return res.status(400).json({ message: `Valor inválido para ${field}` });
        }
        profileData[field] = profile[field].trim() || null;
      }
      if (Object.hasOwn(profile, "languages")) {
        if (
          !Array.isArray(profile.languages) ||
          !profile.languages.every((v) => typeof v === "string")
        ) {
          return res.status(400).json({ message: "Idiomas inválidos" });
        }
        profileData.languages =
          profile.languages
            .map((v) => v.trim())
            .filter(Boolean)
            .join(",") || null;
      }
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Ya existe un usuario con ese email",
      });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
        role: normalizedRole,
        ...profileData,
      },
    });

    const token = generateToken(user);

    return res.status(201).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        name: user.name,
      },
    });
  } catch (error) {
    if (error instanceof ProfilePhotoError) {
      return res.status(400).json({ message: error.message });
    }
    if (error.code === "P2002")
      return res.status(409).json({ message: "Ya existe un usuario con ese email" });
    console.error("REGISTER ERROR:", error);
    return res.status(500).json({
      message: "Error interno al registrar usuario",
    });
  }
};

const login = async (req, res) => {
  try {
    const { email, password, role } = req.body || {};

    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        message: "Email y contraseña son obligatorios",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user) {
      return res.status(401).json({
        message: "Credenciales incorrectas",
      });
    }

    const isValidPassword = await bcrypt.compare(password, user.passwordHash);

    if (!isValidPassword) {
      return res.status(401).json({
        message: "Credenciales incorrectas",
      });
    }

    if (role && String(role).toLowerCase() !== String(user.role).toLowerCase()) {
      return res.status(403).json({
        message: "Este usuario no pertenece a ese tipo de cuenta",
      });
    }

    const token = generateToken(user);

    return res.status(200).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        name: user.name,
      },
    });
  } catch (error) {
    console.error("LOGIN ERROR:", error);
    return res.status(500).json({
      message: "Error interno al iniciar sesión",
    });
  }
};

export default { register, login };
