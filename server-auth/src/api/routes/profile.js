import express from "express";
import profileController from "../controllers/profile.js";
import authMiddleware from "../../authMiddleware.js";

const router = express.Router();

router.get("/", authMiddleware, profileController.show);
router.put("/", authMiddleware, profileController.update);

export default router;
