import { Router } from "express";
import { login, me, register } from "../controllers/auth.controller";
import { authenticate, authorize } from "../middlewares/auth.middleware";
import { loginLimiter } from "../middlewares/rateLimit";

const authRoutes = Router();

authRoutes.post("/register", authenticate, authorize("ADMIN"), register);
authRoutes.post("/login", loginLimiter, login);
authRoutes.get("/me", authenticate, me);

export { authRoutes };
