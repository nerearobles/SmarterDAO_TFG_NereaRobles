import prisma from "../lib/prisma.js";
import { ProfilePhotoError, validateAvatarUrl } from "../lib/profilePhoto.js";

const show = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ message: "Usuario no autenticado" });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,

        companyName: true,
        department: true,
        website: true,
        description: true,
        location: true,
        avatarUrl: true,

        githubUsername: true,
        portfolioUrl: true,
        bio: true,
        background: true,
        developerRole: true,
        skills: true,
        languages: true,
        availability: true,
        canConsult: true,

        createdAt: true,
        updatedAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({ message: "Usuario no encontrado" });
    }

    // Only return the authenticated user's received ratings, with public fields.
    const ratings = await prisma.projectRating.findMany({
      where: { evaluateeId: userId },
      orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
      select: {
        id: true,
        score: true,
        kind: true,
        updatedAt: true,
        evaluator: { select: { id: true, name: true } },
        project: { select: { id: true, title: true } },
      },
    });
    return res.json({
      profile: {
        ...user,
        ratingsReceived: ratings.map((rating) => ({
          ...rating,
          updatedAt: rating.updatedAt.toISOString(),
        })),
      },
    });
  } catch (error) {
    console.error("PROFILE SHOW ERROR:", error);
    return res.status(500).json({ message: "Error al obtener perfil" });
  }
};

const update = async (req, res) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ message: "Usuario no autenticado" });
    }

    const body = req.body;
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return res.status(400).json({ message: "El perfil debe ser un objeto" });
    }
    const fields = [
      "name",
      "companyName",
      "department",
      "website",
      "description",
      "location",
      "githubUsername",
      "portfolioUrl",
      "bio",
      "background",
      "developerRole",
      "skills",
      "languages",
      "availability",
    ];
    const data = {};
    if (Object.hasOwn(body, "avatarUrl")) {
      data.avatarUrl = validateAvatarUrl(body.avatarUrl);
    }
    if (Object.hasOwn(body, "canConsult")) {
      if (req.user.role !== "dev")
        return res
          .status(403)
          .json({ message: "Solo los desarrolladores pueden actuar como consultores" });
      if (typeof body.canConsult !== "boolean")
        return res.status(400).json({ message: "canConsult debe ser booleano" });
      data.canConsult = body.canConsult;
    }
    for (const field of fields) {
      if (!Object.hasOwn(body, field)) continue;
      const value = body[field];
      if (
        field === "languages" &&
        Array.isArray(value) &&
        value.every((v) => typeof v === "string")
      ) {
        data[field] =
          value
            .map((v) => v.trim())
            .filter(Boolean)
            .join(",") || null;
      } else if (typeof value === "string" || (value === null && field !== "name")) {
        if (field === "name" && !value.trim()) {
          return res.status(400).json({ message: "El nombre no puede estar vacío" });
        }
        data[field] = typeof value === "string" ? value.trim() || null : null;
      } else {
        return res.status(400).json({ message: `Valor inválido para ${field}` });
      }
    }
    if (!Object.keys(data).length) {
      return res
        .status(400)
        .json({ message: "No hay campos de perfil para actualizar" });
    }

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,

        companyName: true,
        department: true,
        website: true,
        description: true,
        location: true,
        avatarUrl: true,

        githubUsername: true,
        portfolioUrl: true,
        bio: true,
        background: true,
        developerRole: true,
        skills: true,
        languages: true,
        availability: true,
        canConsult: true,

        updatedAt: true,
      },
    });

    return res.json({
      message: "Perfil actualizado correctamente",
      profile: updatedUser,
    });
  } catch (error) {
    if (error instanceof ProfilePhotoError) {
      return res.status(400).json({ message: error.message });
    }
    if (error.code === "P2025")
      return res.status(404).json({ message: "Usuario no encontrado" });
    console.error("PROFILE UPDATE ERROR:", error);
    return res.status(500).json({ message: "Error al actualizar perfil" });
  }
};

export default { show, update };
