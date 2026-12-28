import express from "express";
import projectController from "../controllers/project.js";
import authMiddleware from "../../authMiddleware.js";

const router = express.Router();
router.use(authMiddleware);
// Role, participant and phase are checked by the service on every operation.
router.get("/", projectController.index);
router.post("/", projectController.create);
router.get("/:projectId", projectController.show);
router.post("/:projectId/ratings", projectController.saveRating);
router.put("/:projectId", projectController.update);
router.post("/:projectId/submit", projectController.submit);
router.post("/:projectId/review", projectController.review);
router.put("/:projectId/scope", projectController.saveScope);
router.post("/:projectId/scope/submit", projectController.submitScope);
router.post("/:projectId/scope/withdraw", projectController.withdrawScope);
router.post("/:projectId/scope/review", projectController.reviewScope);
router.post("/:projectId/team/assign", projectController.assignTeam);
router.post(
  "/:projectId/milestones/:milestoneId/assignment",
  projectController.respondAssignment,
);
router.post(
  "/:projectId/milestones/:milestoneId/delivery",
  projectController.submitDelivery,
);
router.post(
  "/:projectId/milestones/:milestoneId/delivery/review",
  projectController.reviewDelivery,
);
export default router;
