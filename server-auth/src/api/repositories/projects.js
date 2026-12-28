import prisma from "../lib/prisma.js";

const include = {
  ratings: {
    orderBy: { createdAt: "asc" },
    include: {
      evaluator: { select: { id: true, name: true } },
      evaluatee: { select: { id: true, name: true } },
    },
  },
  milestones: {
    orderBy: [{ position: "asc" }, { id: "asc" }],
    include: {
      deliveries: {
        orderBy: [{ submittedAt: "desc" }, { id: "desc" }],
      },
      developer: { select: { id: true, name: true } },
      assignmentAttempts: { select: { developerId: true, status: true } },
    },
  },
  objectives: { orderBy: [{ position: "asc" }, { id: "asc" }] },
  constraints: { orderBy: [{ position: "asc" }, { id: "asc" }] },
  client: { select: { id: true, name: true } },
  consultant: { select: { id: true, name: true } },
};

// Only this adapter knows Prisma. Services operate on the same contract in a transaction.
export function adapter(db) {
  return {
    list: (user) =>
      db.project.findMany({
        where:
          user.role === "client"
            ? { clientId: user.id }
            : {
                OR: [
                  { consultantId: user.id },
                  { milestones: { some: { developerId: user.id } } },
                ],
              },
        include,
        orderBy: { createdAt: "desc" },
      }),

    find: (id) => db.project.findUnique({ where: { id }, include }),

    create: (data) => db.project.create({ data, include }),

    update: (id, version, data) =>
      db.project.updateMany({
        where: { id, version },
        data: { ...data, version: { increment: 1 } },
      }),

    replaceLists: async (id, objectives, constraints) => {
      await db.projectObjective.deleteMany({ where: { projectId: id } });
      await db.projectConstraint.deleteMany({ where: { projectId: id } });

      if (objectives.length)
        await db.projectObjective.createMany({
          data: objectives.map((text, position) => ({
            projectId: id,
            text,
            position,
          })),
        });

      if (constraints.length)
        await db.projectConstraint.createMany({
          data: constraints.map((text, position) => ({
            projectId: id,
            text,
            position,
          })),
        });
    },

    developers: () =>
      db.user.findMany({
        where: { role: "dev" },
        select: {
          id: true,
          name: true,
          skills: true,
          background: true,
          developerRole: true,
          languages: true,
          availability: true,
        },
      }),

    saveRating: (data) =>
      db.projectRating.upsert({
        where: {
          projectId_evaluatorId_evaluateeId: {
            projectId: data.projectId,
            evaluatorId: data.evaluatorId,
            evaluateeId: data.evaluateeId,
          },
        },
        create: data,
        update: {
          score: data.score,
          kind: data.kind,
        },
      }),

    createDelivery: (data) => db.milestoneDelivery.create({ data }),

    reviewDelivery: (id, status, reviewReason) =>
      db.milestoneDelivery.updateMany({
        where: { id, status: "Submitted" },
        data: { status, reviewReason, reviewedAt: new Date() },
      }),

    updateMilestone: (id, data) => db.milestone.update({ where: { id }, data }),

    offerMilestone: async (milestoneId, developerId) => {
      await db.milestoneAssignment.create({ data: { milestoneId, developerId } });
      await db.milestone.update({
        where: { id: milestoneId },
        data: { developerId, status: "WaitingDeveloperAcceptAssignation" },
      });
    },

    respondAssignment: (milestoneId, developerId, status, reason) =>
      db.milestoneAssignment.updateMany({
        where: { milestoneId, developerId, status: "Offered" },
        data: { status, reason, respondedAt: new Date() },
      }),

    approveMilestones: (projectId) =>
      db.milestone.updateMany({
        where: { projectId },
        data: { status: "WaitingDeveloperAssignation" },
      }),

    saveMilestones: async (projectId, items) => {
      const ids = items.filter((item) => item.id != null).map((item) => item.id);
      await db.milestone.deleteMany({ where: { projectId, id: { notIn: ids } } });

      for (const item of items) {
        const { id, ...data } = item;
        if (id != null) await db.milestone.update({ where: { id }, data });
        else await db.milestone.create({ data: { ...data, projectId } });
      }
    },

    consultants: () =>
      db.user.findMany({
        where: { role: "dev", canConsult: true },
        select: {
          id: true,
          name: true,
          skills: true,
          background: true,
          developerRole: true,
          languages: true,
          availability: true,
        },
      }),
  };
}

export const projects = adapter(prisma);

export async function transaction(work) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await prisma.$transaction((db) => work(adapter(db)), {
        isolationLevel: "Serializable",
      });
    } catch (error) {
      if (error.code !== "P2034" || attempt === 2) throw error;
    }
  }
}
