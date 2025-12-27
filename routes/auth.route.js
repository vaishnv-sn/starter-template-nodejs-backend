import { Router } from "express";
import { login, refreshToken } from "../controllers/auth.controller.js";
import { requireAuth } from "../middlewares/auth.middleware.js";

const router = Router();

router.post("/login", login);
router.post("/refresh", requireAuth, refreshToken);

export default router;
