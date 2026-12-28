import { verifyToken } from "./api/lib/jwt.js";

export function authenticate(req, res, next) {
  const authHeader = req.headers.authorization || "";

  if (!authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Token requerido" });
  }

  const token = authHeader.replace("Bearer ", "").trim();

  try {
    const decoded = verifyToken(token);

    req.token = token;
    req.user = {
      id: decoded.userId,
      email: decoded.email,
      role: decoded.role,
      name: decoded.name,
    };
  } catch {
    return res.status(401).json({ message: "Token inválido o expirado" });
  }
  next();
}

export default function authMiddleware(req, res, next) {
  authenticate(req, res, () => {
    if (!["client", "dev"].includes(req.user.role)) {
      return res.status(403).json({ message: "Acceso restringido" });
    }
    next();
  });
}
