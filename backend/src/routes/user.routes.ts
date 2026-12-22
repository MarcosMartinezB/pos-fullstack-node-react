import { Router } from "express";
import { getActiveStaff, getUsers, patchUser, postUser } from "../controllers/user.controller";
import { authenticate, authorize } from "../middlewares/auth.middleware";

const userRoutes = Router();

userRoutes.get("/staff", authenticate, authorize("ADMIN", "CAJERO"), getActiveStaff);
userRoutes.get("/", authenticate, authorize("ADMIN"), getUsers);
userRoutes.post("/", authenticate, authorize("ADMIN"), postUser);
userRoutes.patch("/:id", authenticate, authorize("ADMIN"), patchUser);

export { userRoutes };
