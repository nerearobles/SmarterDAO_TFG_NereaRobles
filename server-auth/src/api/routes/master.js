import express from "express";
import { authenticate } from "../../authMiddleware.js";
import prisma from "../lib/prisma.js";
import { paymentDTO } from "../dto/project.js";

const router = express.Router();
const person = { id: true, name: true };

router.use(authenticate, async (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (req.user.role !== "master") return res.sendStatus(403);
  const account = await prisma.user.findUnique({
    where: { id: req.user.id },
    select: { ...person, role: true, email: true },
  });
  if (account?.role !== "master") return res.sendStatus(401);
  req.user = account;
  next();
});

router.get("/session", (req, res) => res.json({ profile: req.user }));

router.get("/", async (req, res) => {
  const [projects, developers] = await prisma.$transaction(
    [
      prisma.project.findMany({
        orderBy: { title: "asc" },
        select: {
          id: true,
          title: true,
          summary: true,
          status: true,
          client: { select: person },
          consultant: { select: person },
          milestones: {
            orderBy: { position: "asc" },
            select: {
              id: true,
              title: true,
              status: true,
              dueDate: true,
              amount: true,
              developer: { select: person },
              deliveries: {
                where: { status: "Accepted" },
                select: { status: true, reviewedAt: true },
                take: 1,
              },
            },
          },
        },
      }),
      prisma.user.findMany({
        where: { role: "dev" },
        orderBy: { name: "asc" },
        select: {
          ...person,
          email: true,
          canConsult: true,
          developerRole: true,
          skills: true,
          availability: true,
        },
      }),
    ],
    { isolationLevel: "RepeatableRead" },
  );
  for (const project of projects) {
    project.milestones = project.milestones.map((m) => {
      const payment = paymentDTO(m, project.status);
      const { id, title, status, dueDate, amount, developer } = m;
      return { id, title, status, dueDate, amount, developer, payment };
    });
  }
  res.json({ projects, developers });
});

router.use((err, _req, res, _next) => {
  console.error("Master workspace error", err.code || err.name);
  res.sendStatus(500);
});

export default router;
