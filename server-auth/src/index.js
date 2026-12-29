import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import projectsRoutes from "./api/routes/projects.js";
import authRoutes from "./api/routes/auth.js";
import masterRoutes from "./api/routes/master.js";
import profileRoutes from "./api/routes/profile.js";

dotenv.config();

const app = express();

app.use(cors({ origin: "http://localhost:5173" }));
app.use("/api/master", express.json(), masterRoutes);
app.use("/api/projects", express.json(), projectsRoutes);
// A 2 MB photo grows to about 2.7 MB when encoded as a data URL in JSON.
app.use("/auth", express.json({ limit: "3mb" }), authRoutes);
app.use("/api/profile", express.json({ limit: "3mb" }), profileRoutes);

app.use((req, _res, next) => {
  console.log(
    `[${new Date().toISOString()}] ${req.method} ${req.url} ct=${req.headers["content-type"] || "-"}`,
  );
  next();
});

app.get("/", (_req, res) => res.send("Auth server OK"));

app.use((err, _req, res, next) => {
  if (err.type === "entity.too.large") {
    return res.status(413).json({ message: "La petición es demasiado grande" });
  }
  if (err instanceof SyntaxError && "body" in err) {
    return res.status(400).json({
      message: "JSON inválido en el cuerpo de la petición",
    });
  }
  next(err);
});

const PORT = process.env.PORT || 4000;
const host = process.env.SMARTER_DEMO_LOCAL === "1" ? "127.0.0.1" : undefined;
app.listen(PORT, host, () => console.log(`API escuchando en http://localhost:${PORT}`));
